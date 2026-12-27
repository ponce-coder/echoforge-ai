"use client";

import Link from "next/link";
import { useState } from "react";

const FORMSPREE = "https://formspree.io/f/mbdenbdk";

/** Registro en la lista de espera (mismo formulario que Promptcraft v2.1). */
export default function ListaEspera({ origen }: { origen: string }) {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"inicial" | "enviando" | "listo" | "error" | "invalido">("inicial");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const limpio = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) { setEstado("invalido"); return; }
    setEstado("enviando");
    try {
      const res = await fetch(FORMSPREE, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: limpio, mensaje: "Notifícame cuando EchoForge AI esté disponible", origen }),
      });
      setEstado(res.ok ? "listo" : "error");
    } catch {
      setEstado("error");
    }
  }

  if (estado === "listo")
    return <p className="rounded-xl border border-green/30 bg-green/10 px-4 py-3 text-sm text-green">✅ ¡Listo! Te avisaremos cuando las cuentas estén disponibles.</p>;

  return (
    <form onSubmit={enviar} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (estado !== "enviando") setEstado("inicial"); }}
          placeholder="tu@correo.com"
          aria-label="Correo electrónico"
          className={`flex-1 rounded-xl border bg-bg px-4 py-3 text-sm text-t1 outline-none transition-colors placeholder:text-t3 focus:border-purple ${estado === "invalido" ? "border-pink" : "border-border2"}`}
        />
        <button
          type="submit"
          disabled={estado === "enviando"}
          className="rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa)" }}
        >
          {estado === "enviando" ? "Enviando…" : "Notificarme"}
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-t3">
        Al enviar tu correo aceptas que lo usemos solo para avisarte del lanzamiento, según el{" "}
        <Link href="/privacidad" className="text-cyan hover:underline">aviso de privacidad</Link>. Puedes darte de baja cuando quieras.
      </p>
      {estado === "invalido" && <p className="text-xs text-pink">Escribe un correo válido.</p>}
      {estado === "error" && <p className="text-xs text-pink">Hubo un error al enviar. Inténtalo de nuevo.</p>}
    </form>
  );
}
