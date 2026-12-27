"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EVENTO_ABRIR_PREFERENCIAS, guardarPreferencia, leerPreferencia, type Preferencia } from "@/lib/preferencias";

/** Aviso de cookies: aparece en la primera visita y cuando se pide desde «Preferencias de cookies». */
export default function AvisoCookies() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const abrir = () => setVisible(true);
    // Se decide en el navegador, después de montar, para no desajustar el HTML prerenderizado.
    const t = setTimeout(() => setVisible(leerPreferencia() === null), 0);
    window.addEventListener(EVENTO_ABRIR_PREFERENCIAS, abrir);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENTO_ABRIR_PREFERENCIAS, abrir);
    };
  }, []);

  if (!visible) return null;

  const elegir = (p: Preferencia) => {
    guardarPreferencia(p);
    setVisible(false);
  };

  return (
    <div role="dialog" aria-label="Preferencias de cookies" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-[640px] rounded-2xl border border-border2 bg-card/95 p-5 shadow-neo-lg backdrop-blur-xl sm:inset-x-6 sm:bottom-6">
      <p className="mb-1 font-display text-[15px] font-semibold text-t1">🍪 Cookies y privacidad</p>
      <p className="mb-4 text-[13px] leading-relaxed text-t2">
        No usamos cookies de publicidad ni de rastreo. Guardamos tu historial en este navegador y medimos visitas de forma anónima, sin
        cookies, para mejorar el sitio. Puedes rechazar esa medición.{" "}
        <Link href="/cookies" className="text-cyan hover:underline">Más información</Link>
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => elegir("necesarias")}
          className="rounded-xl border border-border2 px-4 py-2.5 text-[13px] font-medium text-t2 transition-colors hover:border-purple hover:text-t1"
        >
          Solo las necesarias
        </button>
        <button
          type="button"
          onClick={() => elegir("todas")}
          className="rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white"
          style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa)" }}
        >
          Aceptar todas
        </button>
      </div>
    </div>
  );
}
