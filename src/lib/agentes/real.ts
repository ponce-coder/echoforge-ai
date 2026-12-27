// Proveedor REAL de agentes: llama a la API de Claude (Anthropic).
// Solo se activa con AGENTES_MODO=real y ANTHROPIC_API_KEY, y la ruta exige además cuentas (Clerk) y créditos.
// Sigue las decisiones de docs/arquitectura-multiagente.md:
//   - Ruta escalonada "Haiku primero" (sección 6): Inteligente = dificultad media, Profundo = dificultad alta.
//   - D4: reintentos solo ante errores transitorios y con el MISMO modelo; un rechazo por seguridad no se reintenta
//     ni se reenvía a otro modelo (sin `fallbacks`): el motor entrega el prompt base y devuelve los créditos.
//   - Se registra modelo, uso y costo de cada ejecución, nunca el contenido del usuario.
import Anthropic from "@anthropic-ai/sdk";
import type { Modo, Objecion, Proveedor, SalidaConstructor, SalidaCritico, SalidaVerificador } from "./tipos";
import { ESQUEMAS, SISTEMA, validarEsquema, type Esquema } from "./instrucciones";

type Familia = "haiku" | "sonnet" | "opus";
type Esfuerzo = "low" | "medium" | "high";
type Paso = [Familia, Esfuerzo];

/** Precios oficiales en US$ por millón de tokens (verificados el 2026-12-22). */
export const MODELOS: Record<Familia, { id: string; entrada: number; salida: number; escrituraCache: number; lecturaCache: number }> = {
  haiku: { id: "claude-haiku-5-5", entrada: 0.1, salida: 0.5, escrituraCache: 0.125, lecturaCache: 0.01 },
  sonnet: { id: "claude-sonnet-5-5", entrada: 2, salida: 10, escrituraCache: 2.5, lecturaCache: 0.1 },
  opus: { id: "claude-opus-5-5", entrada: 4, salida: 20, escrituraCache: 5, lecturaCache: 0.2 },
};

/** Rutas por modo (sección 6). El corrector es un nivel más capaz que el constructor. */
export const RUTAS: Record<Modo, { constructor: Paso; critico: Paso; corrector: Paso; verificador: Paso }> = {
  inteligente: { constructor: ["haiku", "low"], critico: ["sonnet", "low"], corrector: ["sonnet", "low"], verificador: ["sonnet", "low"] },
  profundo: { constructor: ["sonnet", "low"], critico: ["opus", "low"], corrector: ["opus", "low"], verificador: ["opus", "low"] },
};

export const MAX_TOKENS = { constructor: 4000, critico: 1500, verificador: 800 } as const;

/** Haiku 5.5 admite apagar el razonamiento con esfuerzo ≤ high; Sonnet 5.5 con between_tools; Opus 5.5 no permite configurarlo. */
function razonamiento(f: Familia): Anthropic.ThinkingConfigParam | undefined {
  if (f === "haiku") return { type: "disabled" };
  if (f === "sonnet") return { type: "between_tools" };
  return undefined;
}

export function costoUSD(f: Familia, uso: Anthropic.Usage): number {
  const m = MODELOS[f];
  return ((uso.input_tokens ?? 0) * m.entrada + (uso.cache_creation_input_tokens ?? 0) * m.escrituraCache +
    (uso.cache_read_input_tokens ?? 0) * m.lecturaCache + (uso.output_tokens ?? 0) * m.salida) / 1e6;
}

export class RechazoDeSeguridad extends Error { name = "RechazoDeSeguridad"; }

export type Registro = { pasos: { rol: string; modelo: string; entrada: number; salida: number; costoUSD: number }[]; costoUSD: number };

const bloque = (titulo: string, p: string) => `${titulo}:\n${p}\n=== FIN DEL ${titulo} ===`;
const lista = (o: Objecion[]) => o.map((x, i) => `${i + 1}. ${x.texto}`).join("\n");

export function crearProveedorReal(modo: Modo, opciones: { cliente?: Anthropic; apiKey?: string } = {}): Proveedor & { registro: Registro } {
  const cliente = opciones.cliente ?? new Anthropic({ apiKey: opciones.apiKey ?? process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 50_000 });
  const ruta = RUTAS[modo];
  const registro: Registro = { pasos: [], costoUSD: 0 };

  async function llamar<T>(rol: keyof typeof RUTAS.inteligente, sistema: string, mensaje: string, esquema: Esquema, maxTokens: number): Promise<T> {
    const [familia, esfuerzo] = ruta[rol];
    for (let intento = 0; intento < 2; intento++) {
      const sis = intento ? `${sistema}\n\nTu respuesta anterior no fue un JSON válido y completo. Responde SOLO con el JSON del esquema, breve.` : sistema;
      const thinking = razonamiento(familia);
      const r = await cliente.messages.create({
        model: MODELOS[familia].id,
        max_tokens: maxTokens,
        system: sis,
        messages: [{ role: "user", content: mensaje }],
        output_config: { effort: esfuerzo, format: { type: "json_schema", schema: esquema as Record<string, unknown> } },
        ...(thinking ? { thinking } : {}),
      });
      const costo = costoUSD(familia, r.usage);
      registro.pasos.push({ rol, modelo: MODELOS[familia].id, entrada: r.usage.input_tokens, salida: r.usage.output_tokens, costoUSD: costo });
      registro.costoUSD += costo;
      if (r.stop_reason === "refusal") throw new RechazoDeSeguridad(`${rol}: rechazo por seguridad`);
      try {
        const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
        const salida = JSON.parse(texto) as T;
        validarEsquema(salida, esquema);
        return salida;
      } catch (e) {
        if (intento) throw e;
      }
    }
    throw new Error(`${rol}: salida inválida`);
  }

  return {
    simulado: false,
    registro,
    construir(datos, base, objeciones, previo) {
      if (!objeciones?.length) {
        return llamar<SalidaConstructor>("constructor", SISTEMA.constructor, `${datos}\n\n${bloque("PROMPT BASE", base)}`, ESQUEMAS.constructor, MAX_TOKENS.constructor);
      }
      return llamar<SalidaConstructor>("corrector", SISTEMA.constructor,
        `${datos}\n\n${bloque("PROMPT BASE", base)}\n\n${bloque("PROMPT PROPUESTO", previo ?? base)}\n\nOBJECIONES DEL CRÍTICO (resuélvelas todas):\n${lista(objeciones)}`,
        ESQUEMAS.constructor, MAX_TOKENS.constructor);
    },
    critico(datos, base, propuesto) {
      return llamar<SalidaCritico>("critico", SISTEMA.critico, `${datos}\n\n${bloque("PROMPT BASE", base)}\n\n${bloque("PROMPT PROPUESTO", propuesto)}`, ESQUEMAS.critico, MAX_TOKENS.critico);
    },
    verificador(datos, objeciones, corregido) {
      return llamar<SalidaVerificador>("verificador", SISTEMA.verificador, `${datos}\n\nOBJECIONES BLOQUEANTES:\n${lista(objeciones)}\n\n${bloque("VERSIÓN CORREGIDA", corregido)}`, ESQUEMAS.verificador, MAX_TOKENS.verificador);
    },
  };
}
