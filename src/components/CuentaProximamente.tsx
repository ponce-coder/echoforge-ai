import Link from "next/link";
import ListaEspera from "@/components/ListaEspera";

const FUNCIONES = [
  ["🔖", "Guardar prompts favoritos en la nube"],
  ["📂", "Historial sincronizado entre dispositivos"],
  ["🤖", "Agentes de IA que optimizan tu prompt"],
  ["⚙️", "Preferencias y perfil personalizado"],
];

/** Pantalla de cuentas (inicio de sesión y registro) mientras se habilitan. */
export default function CuentaProximamente({ titulo, origen }: { titulo: string; origen: string }) {
  return (
    <div className="mx-auto flex max-w-[480px] flex-col px-5 py-16">
      <div className="rounded-2xl border border-border2 bg-card p-8 shadow-neo-lg">
        <div className="mb-4 text-4xl">🔐</div>
        <span className="mb-3 inline-block rounded-full border border-purple/30 bg-purple/10 px-3 py-1 font-mono text-[10px] tracking-wide text-purple">
          PRÓXIMAMENTE
        </span>
        <h1 className="mb-2 font-display text-[28px] font-bold tracking-tight">{titulo}</h1>
        <p className="mb-6 text-sm leading-relaxed text-t2">
          Las cuentas de usuario todavía no están disponibles. Mientras tanto, el generador es gratuito y no necesita
          registro: tu historial se guarda en este navegador. Déjanos tu correo y te avisamos cuando las cuentas estén listas.
        </p>
        <ListaEspera origen={origen} />
        <ul className="mt-6 space-y-2">
          {FUNCIONES.map(([icono, texto]) => (
            <li key={texto} className="flex items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2.5 text-[13px] text-t2">
              <span>{icono}</span>
              {texto}
              <span className="ml-auto font-mono text-[9px] tracking-wide text-t3">PRÓXIMO</span>
            </li>
          ))}
        </ul>
        <Link
          href="/generador"
          className="mt-6 block rounded-xl py-3 text-center text-sm font-semibold text-white"
          style={{ background: "linear-gradient(90deg,#22d3ee,#a78bfa,#f0abfc)" }}
        >
          ⚡ Usar el generador gratis
        </Link>
      </div>
    </div>
  );
}
