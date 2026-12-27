"use client";

import Link from "next/link";
import { useState } from "react";
import type { Modo, Resultado } from "@/lib/agentes/tipos";

type Respuesta = Resultado & { restantes?: number };
type EF = { estado?: () => { categoria: string | null; ia: string | null } };

const ROLES: Record<string, string> = { constructor: "Constructor", critico: "Crítico", corrector: "Corrector", verificador: "Verificador" };
const ESTADOS: Record<Resultado["estado"], { texto: string; clase: string }> = {
  aprobado: { texto: "Aprobado a la primera", clase: "text-green border-green/40" },
  corregido: { texto: "Corregido tras la revisión", clase: "text-cyan border-cyan/40" },
  degradado: { texto: "Se conservó tu prompt original", clase: "text-t2 border-border2" },
};

/** Panel del Modo Inteligente: envía el prompt generado a los agentes y muestra el resultado. */
export default function MejorarConAgentes() {
  const [modo, setModo] = useState<Modo>("inteligente");
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<Respuesta | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; enlace?: { href: string; texto: string } } | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function mejorar() {
    setAviso(null);
    setResultado(null);
    const prompt = document.querySelector("#prompt-output")?.textContent?.trim() ?? "";
    const estado = (window as unknown as { EF?: EF }).EF?.estado?.();
    if (!prompt || !estado?.categoria) {
      setAviso({ texto: "Primero genera tu prompt con el botón «Generar prompt»." });
      return;
    }
    setCargando(true);
    try {
      const r = await fetch("/api/agentes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt, categoria: estado.categoria, ia: estado.ia || "cualquier IA", modo }),
      });
      const datos = await r.json().catch(() => ({}));
      if (r.ok) setResultado(datos as Respuesta);
      else if (r.status === 401) setAviso({ texto: datos.error, enlace: { href: "/login", texto: "Iniciar sesión" } });
      else if (r.status === 402 || r.status === 403) setAviso({ texto: datos.error, enlace: { href: "/precios", texto: "Ver planes" } });
      else setAviso({ texto: datos.error ?? "No se pudo completar. Intenta de nuevo." });
    } catch {
      setAviso({ texto: "Sin conexión. Revisa tu internet e intenta de nuevo." });
    } finally {
      setCargando(false);
    }
  }

  async function copiar() {
    if (!resultado) return;
    await navigator.clipboard.writeText(resultado.prompt).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <section id="agentes" aria-labelledby="agentes-titulo" className="mx-auto mb-16 mt-2 w-full max-w-[860px] px-4">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-neo sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-purple">BETA · AGENTES DE IA</p>
            <h2 id="agentes-titulo" className="font-display text-[20px] font-bold">Mejorar con agentes</h2>
            <p className="mt-1 text-[13.5px] text-t2">Un constructor mejora tu prompt, un crítico lo revisa y, si hace falta, se corrige y verifica.</p>
          </div>
          <div role="radiogroup" aria-label="Modo" className="flex gap-1 rounded-xl border border-border2 bg-card2 p-1 text-[13px]">
            {(["inteligente", "profundo"] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={modo === m}
                onClick={() => setModo(m)}
                className={`rounded-lg px-3 py-1.5 font-medium ${modo === m ? "bg-white/10 text-t1" : "text-t3 hover:text-t1"}`}
              >
                {m === "inteligente" ? "Inteligente · 1 crédito" : "Profundo · 3 créditos"}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={mejorar}
          disabled={cargando}
          className="mt-4 w-full rounded-xl py-3 text-[14px] font-semibold text-white disabled:opacity-60"
          style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa,#f0abfc)" }}
        >
          {cargando ? "Los agentes están trabajando…" : "✨ Mejorar mi prompt"}
        </button>

        {aviso && (
          <p role="alert" className="mt-4 rounded-xl border border-border2 bg-card2 px-4 py-3 text-[13.5px] text-t2">
            {aviso.texto}{" "}
            {aviso.enlace && <Link href={aviso.enlace.href} className="font-medium text-cyan hover:underline">{aviso.enlace.texto} →</Link>}
          </p>
        )}

        {resultado && (
          <div className="mt-5 space-y-4" aria-live="polite">
            {resultado.simulado && (
              <p className="rounded-xl border border-yellow-400/30 bg-yellow-400/5 px-4 py-2.5 text-[12.5px] text-yellow-200">
                🧪 Demostración: este resultado lo produjo un simulador, sin una IA real y sin costo. Los agentes reales llegarán pronto.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className={`rounded-full border px-3 py-1 font-medium ${ESTADOS[resultado.estado].clase}`}>{ESTADOS[resultado.estado].texto}</span>
              {typeof resultado.restantes === "number" && <span className="text-t3">Créditos restantes este mes: {resultado.restantes}</span>}
            </div>
            <ol className="grid gap-2 sm:grid-cols-2">
              {resultado.pasos.map((p, i) => (
                <li key={i} className="rounded-lg border border-border bg-card2 px-3 py-2 text-[12.5px]">
                  <span className={p.ok ? "text-green" : "text-t3"}>{p.ok ? "✓" : "•"}</span>{" "}
                  <strong className="text-t1">{ROLES[p.rol]}</strong> <span className="text-t2">— {p.detalle}</span>
                </li>
              ))}
            </ol>
            {resultado.cambios.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-t2 marker:text-purple">
                {resultado.cambios.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            )}
            <div className="relative">
              <pre id="agentes-resultado" className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-border2 bg-bg p-4 pt-12 font-mono text-[12.5px] leading-relaxed text-t1">{resultado.prompt}</pre>
              <button onClick={copiar} className="absolute right-3 top-3 rounded-lg border border-border2 bg-card px-3 py-1 text-[12px] text-t2 hover:text-t1">
                {copiado ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
