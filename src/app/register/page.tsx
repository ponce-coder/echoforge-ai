import type { Metadata } from "next";
import MarcoPagina from "@/components/MarcoPagina";
import CuentaProximamente from "@/components/CuentaProximamente";

export const metadata: Metadata = { title: "Crear cuenta · EchoForge AI" };

export default function Pagina() {
  return (
    <MarcoPagina>
      <CuentaProximamente titulo="Crear cuenta" origen="Página /register EchoForge AI" />
    </MarcoPagina>
  );
}
