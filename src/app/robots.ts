import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio";

export default function robots(): MetadataRoute.Robots {
  return {
    // /login y /register son avisos de «Próximamente»: no aportan nada en los buscadores.
    rules: { userAgent: "*", allow: "/", disallow: ["/login", "/register"] },
    sitemap: `${URL_SITIO}/sitemap.xml`,
  };
}
