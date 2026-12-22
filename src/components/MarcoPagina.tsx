import Link from "next/link";
import Navbar from "@/components/Navbar";

/** Marco común de las páginas públicas: fondo aurora, barra de navegación y pie. */
export default function MarcoPagina({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="orbs" aria-hidden>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>
      <Navbar variant="guest" />
      <main className="relative z-10 flex-1">{children}</main>
      <footer className="relative z-10 border-t border-border px-6 py-8 text-center">
        <p className="font-mono text-[11px] tracking-wide text-t3">
          EchoForge AI v2.1 · <span className="text-t2">by Ponce Zaragoza</span> · 2026 ·{" "}
          <span className="tracking-[2px] text-cyan">inspired by XA</span>
        </p>
        <div className="mt-3 flex justify-center gap-5 font-mono text-[11px] text-t3">
          <Link href="/" className="hover:text-t1">Inicio</Link>
          <Link href="/generador" className="hover:text-t1">Generador</Link>
          <Link href="/precios" className="hover:text-t1">Precios</Link>
        </div>
      </footer>
    </div>
  );
}
