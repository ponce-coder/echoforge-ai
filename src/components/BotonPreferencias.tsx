"use client";

import { EVENTO_ABRIR_PREFERENCIAS } from "@/lib/preferencias";

/** Vuelve a abrir el aviso de cookies para cambiar la elección. */
export default function BotonPreferencias({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR_PREFERENCIAS))} className={className}>
      Preferencias de cookies
    </button>
  );
}
