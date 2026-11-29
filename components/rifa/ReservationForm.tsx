"use client";

import { useRef, useState } from "react";
import { formatCOP, type PaqueteTipo } from "@/lib/constants";
import type { ReservationState } from "@/app/actions";
import type { DemoReservationState } from "@/lib/demo/simulate-reservation";
import DemoNotice from "@/components/rifa/DemoNotice";
import { DEMO_RAFFLE } from "@/lib/demo/demo-data";

interface ReservationFormProps {
  selection: { qty: number; price: number; tipo: PaqueteTipo };
  state: ReservationState | DemoReservationState;
  formAction: (formData: FormData) => void;
  isPending: boolean;
  /** Landing-page simulation: adds demo notices and the sign-up CTA. Off for tenants. */
  demo?: boolean;
  /** This tenant's real raffles.nequi_numero (ignored when demo=true). */
  nequiNumero?: string;
  /** This tenant's real raffles.nequi_nombre (ignored when demo=true). */
  nequiNombre?: string;
  /** This tenant's real raffles.qr_url, null when they haven't uploaded one (ignored when demo=true). */
  qrUrl?: string | null;
}

const inputClass =
  "w-full bg-charcoal border border-border text-white text-[15px] px-4 py-3 rounded placeholder:text-gray focus:outline-none focus:border-gold transition";

export default function ReservationForm({
  selection,
  state,
  formAction,
  isPending,
  demo = false,
  nequiNumero,
  nequiNombre,
  qrUrl = null,
}: ReservationFormProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showComprobanteWarning, setShowComprobanteWarning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (state.status === "success") {
    const sampleNumbers = "sampleNumbers" in state ? state.sampleNumbers : [];
    return (
      <div className="max-w-[480px] mx-auto text-center py-10">
        <div className="w-[70px] h-[70px] rounded-full bg-gold flex items-center justify-center mx-auto mb-6 text-[32px] text-charcoal">
          ✓
        </div>
        {demo ? (
          <>
            <h3 className="font-display text-[30px] text-gold">RESERVA CONFIRMADA (EJEMPLO)</h3>
            <p className="text-gray mt-3.5 leading-relaxed">
              Así verían tus compradores su reserva confirmada de {state.cantidad} números.
            </p>
          </>
        ) : (
          <>
            <h3 className="font-display text-[30px] text-gold">PAGO EN VERIFICACIÓN</h3>
            <p className="text-gray mt-3.5 leading-relaxed">
              Tu comprobante fue recibido. Estamos verificando tu pago y te avisaremos por correo
              cuando tus {state.cantidad} números queden confirmados.
            </p>
            <p className="text-gray/70 text-sm mt-4">
              Si no ves el correo en un rato, revisa la carpeta de spam o promociones.
            </p>
          </>
        )}
        {demo && (
          <div className="mt-8">
            {sampleNumbers.length > 0 && (
              <div className="mb-6">
                <div className="text-[13px] tracking-[1.5px] text-gray uppercase">Ejemplo de tus números</div>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {sampleNumbers.map((n) => (
                    <span key={n} className="rounded border border-gold/60 px-3 py-1 font-display text-lg text-gold">
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <DemoNotice detail="Los números son de ejemplo: no se recibió ningún comprobante ni se envió ningún correo." />
            <a
              href="/auth/registro"
              className="mt-6 inline-block rounded bg-red px-7 py-4 text-base font-extrabold text-white transition hover:brightness-110"
            >
              Crea tu propia rifa gratis
            </a>
          </div>
        )}
      </div>
    );
  }

  function pickFile(file: File | null) {
    setFileName(file ? file.name : null);
    if (file) setShowComprobanteWarning(false);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!fileInputRef.current?.files?.length) {
      e.preventDefault();
      setShowComprobanteWarning(true);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;
      pickFile(file);
    }
  }

  return (
    <div className="max-w-[640px] mx-auto">
      {showComprobanteWarning && (
        <div className="fixed top-5 right-5 z-50 max-w-[320px] bg-[oklch(0.85_0.14_85)] text-charcoal rounded-lg shadow-lg px-5 py-4 pr-9">
          <button
            type="button"
            onClick={() => setShowComprobanteWarning(false)}
            aria-label="Cerrar aviso"
            className="absolute top-2 right-2.5 text-charcoal/70 hover:text-charcoal text-lg leading-none cursor-pointer"
          >
            ×
          </button>
          <div className="font-bold text-sm">Falta el comprobante</div>
          <div className="text-sm mt-1">
            Debes subir la imagen del pago antes de enviar el formulario.
          </div>
        </div>
      )}
      <div className="bg-charcoal-card-alt border-[1.5px] border-gold rounded-lg px-7 py-[22px] text-center mb-9">
        <div className="text-[13px] tracking-[1.5px] text-gray uppercase">Reserva en curso</div>
        <div className="font-display text-[32px] text-gold mt-1.5">
          Tienes {selection.qty} números reservados
        </div>
        <div className="text-[13px] text-gray mt-1.5">
          Te los revelamos al confirmar tu pago
        </div>
      </div>

      {demo && (
        <DemoNotice
          className="mb-6"
          detail="No realices ningún pago ni uses datos reales: nada de lo que escribas se envía ni se guarda."
        />
      )}

      <form
        // remount to clear the file picker/dropzone state when the user switches packages
        key={`${selection.tipo}-${selection.qty}`}
        action={formAction}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="paqueteTipo" defaultValue={selection.tipo} />
        <input type="hidden" name="cantidad" defaultValue={selection.qty} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required name="nombre" placeholder="Nombre" className={inputClass} />
          <input required name="apellido" placeholder="Apellido" className={inputClass} />
        </div>
        <input required type="email" name="correo" placeholder="Correo electrónico" className={inputClass} />
        <input required name="whatsapp" placeholder="WhatsApp" className={inputClass} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required name="direccion" placeholder="Dirección" className={inputClass} />
          <input required name="ciudad" placeholder="Ciudad" className={inputClass} />
        </div>

        <div className="mt-5 bg-charcoal-card-alt rounded-lg p-6 flex gap-6 items-center flex-wrap">
          {demo ? (
            <div
              role="img"
              aria-label="Marcador de posición del código QR, no es un código real"
              className="w-[130px] h-[130px] flex-none border border-dashed border-gold/60 rounded flex flex-col items-center justify-center gap-2 bg-charcoal text-gold/70"
            >
              <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span className="text-[11px] font-bold tracking-wide uppercase">{DEMO_RAFFLE.payment.qrLabel}</span>
            </div>
          ) : qrUrl ? (
            <div className="w-[130px] h-[130px] flex-none border border-gold/60 rounded overflow-hidden relative bg-white">
              {/* Plain <img>, not next/image: storage-hosted (Supabase public
                  bucket), matching Hero.tsx's own convention for logoUrl. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="Código QR para pagar por Nequi" className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-[130px] h-[130px] flex-none border border-gold/60 rounded flex items-center justify-center bg-charcoal-card text-center px-3">
              <span className="text-gray text-[12px] leading-snug">Paga desde la app Nequi al número de al lado</span>
            </div>
          )}
          <div>
            <div className="font-extrabold text-[15px]">Paga por Nequi</div>
            <div className="text-gray text-sm mt-1">
              Número:{" "}
              <strong className="text-cream tracking-wide">{demo ? DEMO_RAFFLE.payment.number : nequiNumero}</strong>
            </div>
            <div className="text-gray text-sm">A nombre de: {demo ? DEMO_RAFFLE.payment.holder : nequiNombre}</div>
            <div className="text-gold text-[13px] mt-1.5">
              Monto a pagar: ${formatCOP(selection.price)}
            </div>
          </div>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-2 border-2 border-dashed rounded-lg p-7 text-center cursor-pointer bg-charcoal-card transition ${
            dragActive ? "border-gold" : "border-gold/60"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            name="comprobante"
            accept="image/*,.heic,.heif,application/pdf"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          {fileName ? (
            <div className="text-gold font-bold">📎 {fileName}</div>
          ) : (
            <div className="text-gray">
              Arrastra tu comprobante aquí o haz clic para subir una foto o PDF
            </div>
          )}
        </div>

        {state.status === "error" && (
          <div className="text-red text-sm text-center -mt-1">{state.error}</div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="mt-3 bg-red text-white border-none font-extrabold text-base py-[18px] rounded cursor-pointer hover:brightness-110 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isPending ? "Enviando..." : "Enviar comprobante"}
        </button>
      </form>
    </div>
  );
}
