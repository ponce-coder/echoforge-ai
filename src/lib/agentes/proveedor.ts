// Elige el proveedor de agentes.
//   - "simulado" (predeterminado): demostración determinista, costo US$ 0.
//   - "real": API de Claude. Requiere ANTHROPIC_API_KEY; la ruta exige además cuentas y créditos.
//     Activarlo es la etapa M1 de docs/arquitectura-multiagente.md: necesita aprobación expresa y un
//     límite de gasto configurado en la consola de Anthropic.
import { crearProveedorReal } from "./real";
import { proveedorSimulado } from "./simulado";
import type { Modo, Proveedor } from "./tipos";

export const modoAgentes = () => process.env.AGENTES_MODO ?? "simulado";

export function obtenerProveedor(modo: Modo): (Proveedor & { registro?: ReturnType<typeof crearProveedorReal>["registro"] }) | null {
  const m = modoAgentes();
  if (m === "simulado") return proveedorSimulado;
  if (m === "real" && process.env.ANTHROPIC_API_KEY) return crearProveedorReal(modo);
  return null; // "real" sin clave, u otro valor: deshabilitado
}
