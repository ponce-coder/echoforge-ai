import type { Metadata } from "next";
import FormularioCuenta from "@/components/FormularioCuenta";
import MarcoPagina from "@/components/MarcoPagina";

export const metadata: Metadata = { title: "Iniciar sesión", robots: { index: false } };

export default function Pagina() {
  return (
    <MarcoPagina>
      <FormularioCuenta tipo="entrar" />
    </MarcoPagina>
  );
}
