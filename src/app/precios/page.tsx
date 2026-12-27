import type { Metadata } from "next";
import Link from "next/link";
import MarcoPagina from "@/components/MarcoPagina";
import BotonPago from "@/components/BotonPago";
import ListaEspera from "@/components/ListaEspera";
import { ventaPermitida } from "@/lib/servicios";

export const metadata: Metadata = {
  title: "Precios",
  alternates: { canonical: "/precios" },
  description: "El generador de prompts es gratuito. Los planes con agentes de IA llegarán próximamente.",
};

type Plan = { id: "gratis" | "estudiante" | "plus"; nombre: string; precio: string; periodo: string; nota: string; disponible: boolean; destacado?: boolean; incluye: string[] };

const PLANES: Plan[] = [
  {
    id: "gratis", nombre: "Gratis", precio: "$0", periodo: "MXN", nota: "Disponible hoy, sin registro", disponible: true,
    incluye: ["Generador completo: 8 categorías y +30 IAs", "Lector de PDF en tu navegador", "Humanizador con 4 niveles, incluido Voz propia", "Protección facial en imágenes y video", "Historial guardado en este navegador"],
  },
  {
    id: "estudiante", nombre: "Estudiante", precio: "$49", periodo: "MXN / mes", nota: "Próximamente", disponible: false, destacado: true,
    incluye: ["Todo lo del plan Gratis", "40 créditos al mes para Agentes de IA", "Modo Inteligente: 1 crédito por ejecución", "Prompts guardados en la nube"],
  },
  {
    id: "plus", nombre: "Plus", precio: "$85", periodo: "MXN / mes", nota: "Próximamente", disponible: false,
    incluye: ["Todo lo del plan Estudiante", "80 créditos al mes para Agentes de IA", "Modo Profundo: 3 créditos por ejecución", "Sincronización entre dispositivos"],
  },
];

export default function PaginaPrecios() {
  const venta = ventaPermitida();
  const planes = PLANES.map((p) => (venta && p.id !== "gratis" ? { ...p, disponible: true, nota: "Se renueva cada mes · cancela cuando quieras" } : p));
  return (
    <MarcoPagina>
      <div className="mx-auto max-w-[1080px] px-5 py-14">
        <div className="mb-10 text-center">
          <div className="mb-3 font-mono text-[11px] uppercase tracking-[2px] text-cyan">Precios</div>
          <h1 className="font-display text-[32px] font-bold tracking-tight md:text-[44px]">Empieza gratis, crece cuando lo necesites</h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-t2">
            {venta
              ? "El generador es gratuito. Suscríbete a un plan para usar los Agentes de IA. Precios en pesos mexicanos."
              : "El generador es gratuito. Los planes con Agentes de IA estarán disponibles próximamente; los precios pueden ajustarse antes del lanzamiento."}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {planes.map((p) => (
            <div
              key={p.nombre}
              className={`flex flex-col rounded-2xl border bg-card p-7 shadow-neo ${p.destacado ? "border-purple/40" : "border-border2"}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">{p.nombre}</h2>
                <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] tracking-wide ${p.disponible ? "bg-green/10 text-green" : "bg-purple/10 text-purple"}`}>
                  {p.disponible ? "DISPONIBLE" : "PRÓXIMAMENTE"}
                </span>
              </div>
              <div className="mb-1 flex items-baseline gap-2">
                <span className="font-display text-[40px] font-bold">{p.precio}</span>
                <span className="text-sm text-t3">{p.periodo}</span>
              </div>
              <p className="mb-6 text-xs text-t3">{p.nota}</p>
              <ul className="mb-7 flex-1 space-y-2.5">
                {p.incluye.map((x) => (
                  <li key={x} className="flex gap-2 text-[13px] text-t2">
                    <span className="text-green">✓</span>
                    {x}
                  </li>
                ))}
              </ul>
              {p.disponible && p.id !== "gratis" ? (
                <BotonPago
                  accion="checkout"
                  plan={p.id}
                  className="w-full rounded-xl bg-linear-to-r from-[#22d3ee] via-[#a78bfa] to-[#f0abfc] py-3 text-center text-sm font-semibold text-white disabled:opacity-60"
                >
                  Suscribirme a {p.nombre} →
                </BotonPago>
              ) : p.disponible ? (
                <Link
                  href="/generador"
                  className="rounded-xl py-3 text-center text-sm font-semibold text-white"
                  style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa,#f0abfc)" }}
                >
                  Usar gratis →
                </Link>
              ) : (
                <span className="rounded-xl border border-border2 py-3 text-center text-sm font-medium text-t3">Disponible pronto</span>
              )}
            </div>
          ))}
        </div>

        {!venta && <div id="lista-espera" className="mx-auto mt-12 max-w-[520px] scroll-mt-24 rounded-2xl border border-border2 bg-card p-7 text-center">
          <h2 className="mb-2 font-display text-lg font-semibold">¿Quieres enterarte del lanzamiento?</h2>
          <p className="mb-5 text-sm text-t2">Te escribimos una sola vez, cuando los planes estén disponibles.</p>
          <ListaEspera origen="Página /precios EchoForge AI" />
        </div>}
      </div>
    </MarcoPagina>
  );
}
