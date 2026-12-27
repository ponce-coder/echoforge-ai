import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio";

export default function sitemap(): MetadataRoute.Sitemap {
  const paginas: { ruta: string; prioridad: number }[] = [
    { ruta: "", prioridad: 1 },
    { ruta: "/generador", prioridad: 0.9 },
    { ruta: "/precios", prioridad: 0.7 },
    { ruta: "/privacidad", prioridad: 0.3 },
    { ruta: "/terminos", prioridad: 0.3 },
    { ruta: "/cookies", prioridad: 0.3 },
  ];
  return paginas.map(({ ruta, prioridad }) => ({ url: `${URL_SITIO}${ruta}`, changeFrequency: "monthly", priority: prioridad }));
}
