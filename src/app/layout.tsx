import type { Metadata } from "next";
import AvisoCookies from "@/components/AvisoCookies";
import Estadisticas from "@/components/Estadisticas";
import ProveedorCuentas from "@/components/ProveedorCuentas";
import { NOMBRE_SITIO, URL_SITIO } from "@/lib/sitio";
import "./globals.css";

const descripcion =
  "Genera prompts profesionales para ChatGPT, Claude, Gemini, Midjourney y más de 30 IAs en segundos. Gratis, sin registro y sin saber prompt engineering.";

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: {
    default: "EchoForge AI — Generador de prompts para cualquier IA",
    template: "%s · EchoForge AI",
  },
  description: descripcion,
  applicationName: NOMBRE_SITIO,
  authors: [{ name: "Ponce Zaragoza" }],
  keywords: ["generador de prompts", "prompts", "ChatGPT", "Claude", "Gemini", "Midjourney", "prompt engineering", "IA", "estudiantes"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: NOMBRE_SITIO,
    url: "/",
    title: "EchoForge AI — Generador de prompts para cualquier IA",
    description: descripcion,
  },
  twitter: {
    card: "summary_large_image",
    title: "EchoForge AI — Generador de prompts para cualquier IA",
    description: descripcion,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-bg text-t1">
        <ProveedorCuentas>
          {children}
          <AvisoCookies />
          <Estadisticas />
        </ProveedorCuentas>
      </body>
    </html>
  );
}
