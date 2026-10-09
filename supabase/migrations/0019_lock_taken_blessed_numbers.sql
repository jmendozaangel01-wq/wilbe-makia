-- A blessed number that is already reserved or sold can no longer be removed
-- from the raffle's blessed list: someone holds it, so dropping its blessing
-- would change what that buyer paid for.
--
-- Enforced as a BEFORE UPDATE trigger on raffles.numeros_bendecidos rather than
-- inside actualizar_rifa(): the rule then holds for every writer (the RPC,
-- service-role scripts, future RPCs) and actualizar_rifa() keeps its 0018 body.
-- The trigger runs inside the RPC's transaction, which already holds the raffle
-- row lock (select ... for update), so the check cannot interleave with another
-- edit of the same raffle. Adding blessed numbers is unaffected.
--
-- security definer: the check reads numeros, and RLS must not hide taken rows
-- from it when the writer is a tenant session.

begin;

create function guard_taken_blessed_numbers() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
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

create trigger raffles_guard_taken_blessed_numbers
  before update of numeros_bendecidos on raffles
  for each row
  when (old.numeros_bendecidos is distinct from new.numeros_bendecidos)
  execute function guard_taken_blessed_numbers();

revoke execute on function guard_taken_blessed_numbers() from public, anon, authenticated;

commit;
