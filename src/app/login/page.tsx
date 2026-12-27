import type { Metadata } from "next";
import MarcoPagina from "@/components/MarcoPagina";
import CuentaProximamente from "@/components/CuentaProximamente";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function Pagina() {
  return (
    <MarcoPagina>
      <CuentaProximamente titulo="Iniciar sesión" origen="Página /login EchoForge AI" />
    </MarcoPagina>
  );
}
