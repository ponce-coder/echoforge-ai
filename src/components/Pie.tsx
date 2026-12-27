import Link from "next/link";
import BotonPreferencias from "@/components/BotonPreferencias";
import { CORREO_CONTACTO } from "@/lib/sitio";

/** Pie común: créditos, navegación, páginas legales y contacto. */
export default function Pie() {
  return (
    <footer className="relative z-10 border-t border-border px-6 py-8 text-center">
      <p className="font-mono text-[11px] tracking-wide text-t3">
        EchoForge AI v2.1 · <span className="text-t2">by Ponce Zaragoza</span> · 2026 ·{" "}
        <span className="tracking-[2px] text-cyan">inspired by XA</span>
      </p>
      <nav aria-label="Pie de página" className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 font-mono text-[11px] text-t3">
        <Link href="/" className="hover:text-t1">Inicio</Link>
        <Link href="/generador" className="hover:text-t1">Generador</Link>
        <Link href="/precios" className="hover:text-t1">Precios</Link>
        <Link href="/privacidad" className="hover:text-t1">Aviso de privacidad</Link>
        <Link href="/terminos" className="hover:text-t1">Términos y condiciones</Link>
        <Link href="/cookies" className="hover:text-t1">Cookies</Link>
        <BotonPreferencias className="hover:text-t1" />
        <a href={`mailto:${CORREO_CONTACTO}`} className="hover:text-t1">Contacto</a>
      </nav>
    </footer>
  );
}
