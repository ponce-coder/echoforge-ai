"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Abre Stripe Checkout (suscribirse a un plan) o el portal de Stripe (administrar la suscripción). */
export default function BotonPago({ accion, plan, children, className }: { accion: "checkout" | "portal"; plan?: "estudiante" | "plus"; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ir() {
    setCargando(true);
    setError(null);
    try {
      const r = await fetch(`/api/pagos/${accion}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan }) });
      const datos = await r.json().catch(() => ({}));
      if (r.status === 401) router.push("/login");
      else if (datos.url) window.location.href = datos.url;
      else setError(datos.error ?? "No se pudo abrir el pago.");
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div>
      <button onClick={ir} disabled={cargando} className={className}>
        {cargando ? "Abriendo…" : children}
      </button>
      {error && <p role="alert" className="mt-2 text-center text-[12px] text-pink">{error}</p>}
    </div>
  );
}
