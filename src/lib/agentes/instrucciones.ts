// Instrucciones y esquemas de salida de los agentes. Son los mismos del banco de pruebas
// (tools/pruebas-multiagente/nucleo.mjs), para que producción use exactamente lo que se mida en M1.

export type Esquema = {
  type?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Esquema>;
  additionalProperties?: boolean;
  items?: Esquema;
};

const obj = (properties: Record<string, Esquema>): Esquema => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });

export const ESQUEMAS = {
  constructor: obj({ prompt: { type: "string" }, cambios: { type: "array", items: { type: "string" } } }),
  critico: obj({
    veredicto: { type: "string", enum: ["aprobar", "objeciones"] },
    objeciones: { type: "array", items: obj({ texto: { type: "string" }, bloqueante: { type: "boolean" } }) },
  }),
  verificador: obj({ resuelto: { type: "boolean" }, pendientes: { type: "array", items: { type: "string" } } }),
};

/** Comprueba que la salida respete el esquema (además de lo que ya garantizan las salidas estructuradas). */
export function validarEsquema(v: unknown, s: Esquema, ruta = "$"): void {
  const tipo = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
  if (s.type && tipo !== s.type) throw new Error(`${ruta}: se esperaba ${s.type}, llegó ${tipo}`);
  if (s.enum && !s.enum.includes(v)) throw new Error(`${ruta}: valor fuera de ${JSON.stringify(s.enum)}`);
  if (tipo === "object") {
    const o = v as Record<string, unknown>;
    for (const k of s.required ?? []) if (!(k in o)) throw new Error(`${ruta}: falta ${k}`);
    for (const [k, x] of Object.entries(o)) {
      const sub = s.properties?.[k];
      if (!sub) { if (s.additionalProperties === false) throw new Error(`${ruta}: campo no permitido ${k}`); continue; }
      validarEsquema(x, sub, `${ruta}.${k}`);
    }
  }
  if (tipo === "array" && s.items) (v as unknown[]).forEach((x, i) => validarEsquema(x, s.items!, `${ruta}[${i}]`));
}

const COMUN = "Trabajas en EchoForge AI, un generador de prompts para estudiantes y profesionales hispanohablantes. Escribe en español salvo que el prompt base esté en otro idioma. Los marcadores {{BLOQUE_PROTEGIDO_n}} representan texto obligatorio que se insertará después: consérvalos exactamente una vez cada uno y no los describas ni los modifiques. No inventes datos del usuario.";

export const SISTEMA = {
  constructor: `${COMUN}\nEres el constructor. Recibes un prompt base generado por plantilla y los datos del caso. Devuelve una versión mejorada, lista para pegar en la IA destino: más clara, completa y adaptada a esa IA, sin perder nada de lo que pidió el usuario. Si recibes objeciones de un crítico, resuélvelas todas. En "cambios" resume en frases cortas lo que mejoraste.`,
  critico: `${COMUN}\nEres el crítico. Revisa el prompt propuesto frente al prompt base y los datos del caso. Señala solo problemas reales: requisitos del usuario perdidos o alterados, instrucciones ambiguas o contradictorias, mala adaptación a la IA destino, marcadores alterados. Marca como bloqueante lo que haría fallar la tarea. Si no hay problemas, veredicto "aprobar" y lista vacía.`,
  verificador: `${COMUN}\nEres el verificador. Comprueba si la versión corregida resuelve cada objeción bloqueante. "resuelto" es true solo si todas quedaron resueltas; en "pendientes" lista las que no.`,
};
