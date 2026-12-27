/** Datos públicos del sitio, compartidos por metadatos, páginas legales y pie. */
export const NOMBRE_SITIO = "EchoForge AI";
export const CORREO_CONTACTO = "santiagopzponce@gmail.com";
export const RESPONSABLE = "Santiago Ponce Zaragoza";
export const DOMICILIO = "Cuautitlán Izcalli, Estado de México, México";
export const FECHA_LEGAL = "27 de diciembre de 2026";

/**
 * URL pública del sitio. Prioridad: NEXT_PUBLIC_SITE_URL (dominio propio, cuando exista),
 * después el dominio de producción que Vercel expone al compilar, y en local localhost.
 */
export const URL_SITIO = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
