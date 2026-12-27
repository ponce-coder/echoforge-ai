import type { Metadata } from "next";
import FormularioCuenta from "@/components/FormularioCuenta";
import MarcoPagina from "@/components/MarcoPagina";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false } };

export default function Pagina() {
  return (
    <MarcoPagina>
      <FormularioCuenta tipo="registro" />
    </MarcoPagina>
  );
}
