/** Preferencias de cookies y estadísticas, guardadas solo en el navegador del visitante. */
export type Preferencia = "todas" | "necesarias";

export const CLAVE_PREFERENCIAS = "echoforge-ai_preferencias";
export const EVENTO_ABRIR_PREFERENCIAS = "echoforge:abrir-preferencias";

export function leerPreferencia(): Preferencia | null {
  try {
    const v = localStorage.getItem(CLAVE_PREFERENCIAS);
    return v === "todas" || v === "necesarias" ? v : null;
  } catch {
    return null;
  }
}

export function guardarPreferencia(p: Preferencia) {
  try {
    localStorage.setItem(CLAVE_PREFERENCIAS, p);
  } catch {}
}

/** Las estadísticas solo se envían si la persona no las rechazó. */
export const estadisticasPermitidas = () => leerPreferencia() !== "necesarias";
