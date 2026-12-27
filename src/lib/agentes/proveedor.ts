// Elige el proveedor de agentes. Hoy solo existe el simulado: el modo real se habilitará
// cuando se apruebe expresamente la etapa de pruebas M1 (ver docs/arquitectura-multiagente.md).
import { proveedorSimulado } from "./simulado";
import type { Proveedor } from "./tipos";

export function obtenerProveedor(): Proveedor | null {
  const modo = process.env.AGENTES_MODO ?? "simulado";
  if (modo === "simulado") return proveedorSimulado;
  return null; // "real" u otro valor: no habilitado en este código
}
