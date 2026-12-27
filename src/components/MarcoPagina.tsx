import Navbar from "@/components/Navbar";
import Pie from "@/components/Pie";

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
      <Pie />
    </div>
  );
}
