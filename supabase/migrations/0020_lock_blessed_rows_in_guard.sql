-- Fix a race in guard_taken_blessed_numbers() (0019).
--
-- 0019 assumed the raffle row lock taken by actualizar_rifa() serialized the
-- check. It does not serialize against reservations: reservar_numeros_rifa
-- never locks the raffle row, it locks numeros rows (for update skip locked).
-- A plain read could see a number as 'disponible', let the edit through, and
-- the resync in actualizar_rifa() would then strip the blessing from a number a
-- concurrent reservation had just taken.
--
-- The guard now locks the numeros rows being un-blessed before checking them.
-- If a reservation holds one, the guard waits for it to finish and then sees
-- the row's latest estado; if the guard locks first, the reservation's
-- skip locked passes over that number. Rows are locked in numero order to keep
-- lock acquisition consistent with other RPCs that lock numeros rows.
--
-- The trigger from 0019 references the function by name, so replacing the
-- function body is enough; the trigger itself is unchanged.

begin;

create or replace function guard_taken_blessed_numbers() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1
  from numeros n
  where n.raffle_id = old.id
    and n.numero = any(coalesce(old.numeros_bendecidos, array[]::integer[]))
    and not (n.numero = any(coalesce(new.numeros_bendecidos, array[]::integer[])))
  order by n.numero
  for update;

  if exists (
    select 1
    from numeros n
    where n.raffle_id = old.id
      and n.estado <> 'disponible'
      and n.numero = any(coalesce(old.numeros_bendecidos, array[]::integer[]))
      and not (n.numero = any(coalesce(new.numeros_bendecidos, array[]::integer[])))
  ) then
    raise exception 'No puedes quitar un número bendecido que ya está reservado o vendido';
  end if;

  return new;
end;
$$;

revoke execute on function guard_taken_blessed_numbers() from public, anon, authenticated;

commit;
