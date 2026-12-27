import MarcoPagina from "@/components/MarcoPagina";
import { FECHA_LEGAL } from "@/lib/sitio";

/** Estructura común de las páginas legales: título, fecha de actualización y secciones. */
export function PaginaLegal({ titulo, intro, children }: { titulo: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <MarcoPagina>
      <article className="mx-auto max-w-[760px] px-5 pb-16 pt-12 text-[15px] leading-relaxed text-t2">
        <p className="mb-3 font-mono text-[11px] tracking-[2px] text-cyan">LEGAL</p>
        <h1 className="mb-2 font-display text-[30px] font-bold tracking-tight text-t1 md:text-[38px]">{titulo}</h1>
        <p className="mb-8 font-mono text-[12px] text-t3">Última actualización: {FECHA_LEGAL}</p>
        <div className="mb-8 rounded-2xl border border-border2 bg-card p-5 text-t2">{intro}</div>
        <div className="space-y-8">{children}</div>
      </article>
    </MarcoPagina>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-[19px] font-semibold text-t1">{titulo}</h2>
      {children}
    </section>
  );
}

export function Lista({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-purple">{children}</ul>;
}
