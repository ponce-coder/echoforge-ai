import type { Metadata } from "next";
import MarcoPagina from "@/components/MarcoPagina";
import Generador from "@/components/generador/Generador";
import MejorarConAgentes from "@/components/MejorarConAgentes";

export const metadata: Metadata = {
  title: "Generador de prompts",
  alternates: { canonical: "/generador" },
  description: "Elige la categoría, la IA destino y los detalles de tu tarea, y obtén un prompt profesional listo para copiar.",
};

export default function PaginaGenerador() {
  return (
    <MarcoPagina>
      <header className="px-5 pb-6 pt-10 text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5">
          <div className="h-[7px] w-[7px] rounded-full bg-green animate-pulse-dot" />
          <span className="font-mono text-[11px] tracking-wide text-t2">ECHOFORGE AI v2.1 · GENERADOR</span>
        </div>
        <h1 className="font-display text-[30px] font-bold tracking-tight md:text-[44px]">
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg,#22d3ee,#a78bfa,#f0abfc)" }}>
            Genera tu prompt
          </span>
        </h1>
        <p className="mt-2 text-[15px] text-t2">Completa los pasos y obtén un prompt profesional listo para copiar.</p>
      </header>
      <Generador />
      <MejorarConAgentes />
    </MarcoPagina>
  );
}
