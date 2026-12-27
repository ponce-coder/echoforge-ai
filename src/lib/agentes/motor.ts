// Flujo de agentes: constructor → crítico → (si hay objeciones bloqueantes) corrector → verificador.
// Misma lógica que tools/pruebas-multiagente/rutas.mjs. Si algo falla, se entrega el prompt base (resultado "degradado").
import { marcasIntactas, separarBloques, unirBloques } from "./bloques";
import type { Entrada, Paso, Proveedor, Resultado } from "./tipos";

export const CREDITOS_POR_MODO = { inteligente: 1, profundo: 3 } as const;
export const MAX_CARACTERES = 20_000;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const datosCaso = (e: Entrada) => `Categoría: ${e.categoria}\nIA destino: ${e.ia}\nModo: ${e.modo}`;

export async function ejecutar(entrada: Entrada, proveedor: Proveedor): Promise<Resultado> {
  const { cuerpo: base, bloques } = separarBloques(entrada.prompt);
  const datos = datosCaso(entrada);
  const pasos: Paso[] = [];
  const comun = { simulado: proveedor.simulado, creditos: CREDITOS_POR_MODO[entrada.modo] };
  const degradado = (motivo: string, objeciones: Resultado["objeciones"] = []): Resultado => ({
    estado: "degradado", prompt: entrada.prompt, cambios: [], objeciones, pasos: [...pasos, { rol: "verificador", ok: false, detalle: motivo }], ...comun,
  });

  try {
    const c1 = await proveedor.construir(datos, base);
    if (!marcasIntactas(c1.prompt, bloques)) return degradado("El constructor alteró un bloque protegido.");
    pasos.push({ rol: "constructor", ok: true, detalle: plural(c1.cambios.length, "mejora", "mejoras") });

    const cr = await proveedor.critico(datos, base, c1.prompt);
    const bloqueantes = cr.objeciones.filter((o) => o.bloqueante);
    pasos.push({ rol: "critico", ok: true, detalle: bloqueantes.length ? plural(bloqueantes.length, "objeción bloqueante", "objeciones bloqueantes") : "aprobado" });
    if (cr.veredicto === "aprobar" || !bloqueantes.length) {
      return { estado: "aprobado", prompt: unirBloques(c1.prompt, bloques), cambios: c1.cambios, objeciones: cr.objeciones, pasos, ...comun };
    }

    const c2 = await proveedor.construir(datos, base, bloqueantes, c1.prompt);
    if (!marcasIntactas(c2.prompt, bloques)) return degradado("El corrector alteró un bloque protegido.", cr.objeciones);
    pasos.push({ rol: "corrector", ok: true, detalle: plural(c2.cambios.length, "corrección", "correcciones") });

    const v = await proveedor.verificador(datos, bloqueantes, c2.prompt);
    pasos.push({ rol: "verificador", ok: v.resuelto, detalle: v.resuelto ? "objeciones resueltas" : `pendiente: ${v.pendientes.join(", ")}` });
    if (!v.resuelto) return { estado: "degradado", prompt: entrada.prompt, cambios: [], objeciones: cr.objeciones, pasos, ...comun };
    return { estado: "corregido", prompt: unirBloques(c2.prompt, bloques), cambios: [...c1.cambios, ...c2.cambios], objeciones: cr.objeciones, pasos, ...comun };
  } catch (e) {
    if (e instanceof Error && e.name === "RechazoDeSeguridad") return degradado("La solicitud no pasó los filtros de seguridad; se entrega el prompt base.");
    return degradado("Un agente no respondió; se entrega el prompt base.");
  }
}
