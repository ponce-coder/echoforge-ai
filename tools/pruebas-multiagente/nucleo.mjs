// Núcleo del banco de pruebas: configuración de modo, puerta de gasto real, reservas, caché de respuestas, reintentos,
// precios oficiales, esquemas de salida e instrucciones de los agentes.
//
// La PUERTA DE GASTO REAL vive aquí, no en ejecutar.mjs: ningún script que importe este módulo puede llamar a la API
// sin (1) el libro real canónico válido y (2) autorizarGastoReal() con la frase y el código de un solo uso del libro.
import Anthropic from "@anthropic-ai/sdk";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { abrirLibro, dirCanonico, PresupuestoAgotado, LibroInvalido, BloqueoOcupado, SobrecostoDetectado } from "./libro.mjs";
import { crearFetchSimulado } from "./simulador.mjs";

export { PresupuestoAgotado, LibroInvalido, BloqueoOcupado, SobrecostoDetectado };
export class ErrorFatal extends Error { name = "ErrorFatal"; }
export class LlamadaIncierta extends Error { name = "LlamadaIncierta"; }
export class CacheInvalida extends Error { name = "CacheInvalida"; }
export class GastoNoAutorizado extends Error { name = "GastoNoAutorizado"; }
/** Errores que detienen toda la ejecución (nunca se convierten en un resultado de calidad). */
export const ERRORES_QUE_DETIENEN = ["PresupuestoAgotado", "LibroInvalido", "BloqueoOcupado", "ErrorFatal", "LlamadaIncierta", "CacheInvalida", "GastoNoAutorizado", "SobrecostoDetectado"];

// ── Modelos y precios oficiales (US$ por millón de tokens; verificados el 2026-12-22) ──
export const MODELOS = {
  haiku: { id: "claude-haiku-5-5", entrada: 0.1, salida: 0.5, escrituraCache: 0.125, lecturaCache: 0.01, umbralLargo: 100_000, entradaLarga: 0.5, salidaLarga: 2.5 },
  sonnet: { id: "claude-sonnet-5-5", entrada: 2, salida: 10, escrituraCache: 2.5, lecturaCache: 0.1 },
  opus: { id: "claude-opus-5-5", entrada: 4, salida: 20, escrituraCache: 5, lecturaCache: 0.2 },
};
export const ESFUERZOS = ["low", "medium", "high"];
export const SOBRECARGA_TOKENS = 500; // tokens que añaden las salidas estructuradas y el formato del mensaje (estimación conservadora)
const CARACTERES_POR_TOKEN = 3; // conservador: el español real ronda 3,5–4 caracteres por token

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

/** Razonamiento: se apaga donde el modelo lo permite (Haiku: disabled con esfuerzo ≤ high; Sonnet 5.5: between_tools). Opus 5.5 no permite apagarlo. */
function configuracionRazonamiento(modelo) {
  if (modelo === "haiku") return { type: "disabled" };
  if (modelo === "sonnet") return { type: "between_tools" };
  return undefined; // Opus 5.5: adaptativo siempre; se controla con el esfuerzo
}

export function construirCuerpo({ modelo, esfuerzo, maxTokens, sistema, mensaje, esquema }) {
  const m = MODELOS[modelo];
  if (!m) throw new ErrorFatal(`Modelo desconocido: ${modelo}`);
  if (!ESFUERZOS.includes(esfuerzo)) throw new ErrorFatal(`Esfuerzo no admitido: ${esfuerzo}`);
  const cuerpo = {
    model: m.id,
    max_tokens: maxTokens,
    system: sistema,
    messages: [{ role: "user", content: mensaje }],
    output_config: { effort: esfuerzo, format: { type: "json_schema", schema: esquema } },
  };
  const razonamiento = configuracionRazonamiento(modelo);
  if (razonamiento) cuerpo.thinking = razonamiento;
  verificarCuerpo(cuerpo);
  return cuerpo;
}

/** Rechaza antes de gastar las peticiones que la API devolvería con 400. */
export function verificarCuerpo(c) {
  const permitidos = new Set(["model", "max_tokens", "system", "messages", "output_config", "thinking"]);
  for (const k of Object.keys(c)) if (!permitidos.has(k)) throw new ErrorFatal(`Campo no permitido en la petición: ${k}`);
  if (!Object.values(MODELOS).some((m) => m.id === c.model)) throw new ErrorFatal(`Modelo no permitido: ${c.model}`);
  if (!(Number.isInteger(c.max_tokens) && c.max_tokens > 0 && c.max_tokens <= 16000)) throw new ErrorFatal(`max_tokens fuera de rango: ${c.max_tokens}`);
  if (c.model === MODELOS.opus.id && c.thinking) throw new ErrorFatal("Opus 5.5 no admite configurar el razonamiento.");
  if (c.thinking?.type === "disabled" && c.model !== MODELOS.haiku.id) throw new ErrorFatal("Solo Haiku 5.5 admite thinking disabled.");
  if (c.thinking?.type === "between_tools" && c.model !== MODELOS.sonnet.id) throw new ErrorFatal("Solo Sonnet 5.5 admite between_tools.");
  if (c.output_config?.format?.type !== "json_schema") throw new ErrorFatal("Falta el formato de salida estructurada.");
}

/** Peor caso de una petición: toda la entrada al precio más alto de entrada y todo max_tokens de salida. */
export function peorCasoUSD(cuerpo) {
  const m = Object.values(MODELOS).find((x) => x.id === cuerpo.model);
  const caracteres = cuerpo.system.length + cuerpo.messages.reduce((n, x) => n + x.content.length, 0) + JSON.stringify(cuerpo.output_config.format.schema).length;
  const tokensEntrada = Math.ceil(caracteres / CARACTERES_POR_TOKEN) + SOBRECARGA_TOKENS;
  const largo = m.umbralLargo && tokensEntrada > m.umbralLargo;
  const precioEntrada = Math.max(largo ? m.entradaLarga : m.entrada, m.escrituraCache);
  const precioSalida = largo ? m.salidaLarga : m.salida;
  return (tokensEntrada * precioEntrada + cuerpo.max_tokens * precioSalida) / 1e6;
}

export function costoUSD(modeloId, uso) {
  const m = Object.values(MODELOS).find((x) => x.id === modeloId);
  const e = uso.input_tokens ?? 0, cw = uso.cache_creation_input_tokens ?? 0, cr = uso.cache_read_input_tokens ?? 0, s = uso.output_tokens ?? 0;
  const largo = m.umbralLargo && e + cw + cr > m.umbralLargo;
  return (e * (largo ? m.entradaLarga : m.entrada) + cw * m.escrituraCache + cr * m.lecturaCache + s * (largo ? m.salidaLarga : m.salida)) / 1e6;
}

// ── Configuración y puerta de gasto real ─────────────────────────────
let CFG = null;

/**
 * modo: "simulado" | "real".
 * dir/dirAnclas: solo en el entorno de pruebas (PRUEBAS_ENTORNO_DE_PRUEBA=1 y carpetas dentro de la carpeta temporal del sistema).
 * fetchPrueba: solo en el entorno de pruebas; sustituye a la red (en ese entorno la red real está siempre bloqueada).
 */
export function configurar({ modo, dir, dirAnclas, reintentarInciertas = false, fetchPrueba } = {}) {
  if (modo !== "simulado" && modo !== "real") throw new ErrorFatal(`Modo inválido: ${JSON.stringify(modo)}`);
  const entornoPrueba = process.env.PRUEBAS_ENTORNO_DE_PRUEBA === "1";
  const tmp = fs.realpathSync(os.tmpdir()) + path.sep;
  const dentroDeTmp = (d) => d && path.resolve(d).startsWith(tmp);
  if (dir || dirAnclas || fetchPrueba) {
    if (!entornoPrueba || !dentroDeTmp(dir) || !dentroDeTmp(dirAnclas))
      throw new ErrorFatal("Carpetas alternativas y red simulada solo se admiten en el entorno de pruebas (PRUEBAS_ENTORNO_DE_PRUEBA=1 y carpetas dentro de la carpeta temporal del sistema).");
  }
  const datos = dir ?? dirCanonico(modo);
  const libro = abrirLibro({ modo, dir: datos, ...(dirAnclas ? { dirAnclas } : {}) });
  let fetchImpl;
  if (modo === "simulado") fetchImpl = crearFetchSimulado();
  else if (entornoPrueba) fetchImpl = fetchPrueba ?? (async () => { throw new Error("Red real bloqueada en el entorno de pruebas."); });
  else fetchImpl = undefined; // fetch nativo: solo con la carpeta canónica y tras autorizarGastoReal()
  CFG = {
    modo, libro, reintentarInciertas, entornoPrueba, autorizacion: null,
    redBloqueada: modo === "real" && entornoPrueba && !fetchPrueba,
    respuestas: path.join(datos, "respuestas"), resultados: path.join(datos, "resultados"),
    cliente: new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || "inyectada-por-el-proxy", // con --acceso-por-proxy el proxy del entorno sustituye la cabecera
      maxRetries: 0, // los reintentos los decide el banco (cada intento lleva su propia reserva)
      timeout: 120_000,
      ...(fetchImpl ? { fetch: fetchImpl } : {}),
    }),
  };
  return CFG;
}

const cfg = () => { if (!CFG) throw new ErrorFatal("Llama a configurar() antes de usar el núcleo."); return CFG; };
export const estadoGasto = () => cfg().libro.leer();

/** Frase de confirmación del modo real. Incluye un código de un solo uso derivado del último evento del libro. */
export function fraseEsperada() {
  const e = estadoGasto();
  return `AUTORIZO ${e.etapa} HASTA US$ ${e.presupuestoUSD.toFixed(2)} CODIGO ${e.ultimoHash.slice(0, 6).toUpperCase()}`;
}

/** Valida la frase contra el libro y registra la autorización. Sin esto, el modo real no envía ninguna petición. */
export function autorizarGastoReal(respuesta) {
  const c = cfg();
  if (c.modo !== "real") return;
  const esperada = fraseEsperada();
  if ((respuesta ?? "").trim() !== esperada) throw new GastoNoAutorizado("Confirmación incorrecta o vencida (el código cambia con cada evento del libro). No se hizo ninguna llamada.");
  const ev = c.libro.registrar("autorizacion", { frase: esperada, pid: process.pid });
  c.autorizacion = { genesis: estadoGasto().genesis, evento: ev.n };
}

// ── Caché de respuestas pagadas ─────────────────────────────────────
function leerCache(clave, estado) {
  const ruta = path.join(cfg().respuestas, `${clave}.json`);
  if (!fs.existsSync(ruta)) return null;
  let e;
  try { e = JSON.parse(fs.readFileSync(ruta, "utf8")); } catch { throw new CacheInvalida(`La respuesta guardada ${ruta} está dañada. Revísala antes de continuar (no se borra automáticamente).`); }
  const liq = estado.liquidaciones.get(e.reservaId);
  if (e.clave !== clave || e.modo !== cfg().modo || e.genesis !== estado.genesis || !liq || liq.clave !== clave || Math.abs(liq.costoUSD - e.costoUSD) > 1e-6)
    throw new CacheInvalida(`La respuesta guardada ${ruta} no corresponde a un pago registrado en este libro (modo ${cfg().modo}). No se reutiliza.`);
  return e;
}

function guardarCache(entrada) {
  fs.mkdirSync(cfg().respuestas, { recursive: true });
  const ruta = path.join(cfg().respuestas, `${entrada.clave}.json`);
  const tmp = `${ruta}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(entrada, null, 1)); fs.renameSync(tmp, ruta);
}

// ── Llamada a la API ─────────────────────────────────────────────────
const TRANSITORIOS = new Set([408, 409, 429, 500, 502, 503, 504, 529]);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Hace una llamada con reserva previa. Devuelve { ok, salida | codigo, registro }.
 * codigo: RECHAZO (rechazo por seguridad), MAX_TOKENS, SALIDA_INVALIDA, ERROR_API (transitorio persistente).
 */
export async function llamar({ rol, modelo, esfuerzo, maxTokens, sistema, mensaje, esquema, validar }) {
  cfg();
  const registro = { rol, modelo, esfuerzo, intentos: 0, costoUSD: 0, costoOriginalUSD: 0, reutilizada: false, uso: [] };
  for (let formato = 0; formato < 2; formato++) {
    const sis = formato ? `${sistema}\n\nTu respuesta anterior no fue un JSON válido y completo. Responde SOLO con el JSON del esquema, breve.` : sistema;
    const cuerpo = construirCuerpo({ modelo, esfuerzo, maxTokens, sistema: sis, mensaje, esquema });
    const r = await enviar(cuerpo, rol, modelo, registro);
    if (r.rechazo) return { ok: false, codigo: "RECHAZO", registro };
    if (r.errorApi) return { ok: false, codigo: "ERROR_API", registro };
    if (r.datos.stop_reason === "max_tokens") { if (formato) return { ok: false, codigo: "MAX_TOKENS", registro }; continue; }
    let salida;
    try {
      const texto = r.datos.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      salida = JSON.parse(texto);
      validarEsquema(salida, esquema);
      validar?.(salida);
    } catch (e) {
      if (formato) return { ok: false, codigo: "SALIDA_INVALIDA", detalle: e.message, registro };
      continue;
    }
    return { ok: true, salida, registro };
  }
  return { ok: false, codigo: "SALIDA_INVALIDA", registro };
}

async function enviar(cuerpo, rol, modelo, registro) {
  const c = cfg();
  const estado = estadoGasto();
  const clave = sha256(JSON.stringify({ modo: c.modo, etapa: estado.etapa, genesis: estado.genesis, cuerpo }));
  const cache = leerCache(clave, estado);
  if (cache) {
    registro.reutilizada = true; registro.costoOriginalUSD += cache.costoUSD; registro.uso.push(cache.uso);
    return interpretar(cache.respuesta);
  }
  if (estado.pendientes.some((p) => p.clave === clave) && !c.reintentarInciertas)
    throw new LlamadaIncierta(`Hay una llamada anterior idéntica (${rol}, ${modelo}) que quedó en vuelo y pudo cobrarse. Concíliala con la consola (node libro.mjs resolver ...) o relanza con --reintentar-inciertas; su reserva sigue contando.`);
  if (c.modo === "real" && !c.autorizacion) throw new GastoNoAutorizado("Modo real sin autorización registrada en el libro (autorizarGastoReal). No se hizo ninguna llamada.");
  if (c.modo === "real" && c.autorizacion.genesis !== estado.genesis) throw new GastoNoAutorizado("La autorización pertenece a otro libro.");
  if (c.redBloqueada) throw new ErrorFatal("Red real bloqueada en el entorno de pruebas: ninguna llamada sale a la API.");

  for (let intento = 1; intento <= 3; intento++) {
    registro.intentos++;
    const usd = peorCasoUSD(cuerpo);
    const id = c.libro.reservar({ usd, clave, rol, modelo });
    let datos = null, status = null, sinConexion = false;
    try {
      const { data, response } = await c.cliente.messages.create(cuerpo).withResponse();
      datos = data; status = response.status;
    } catch (e) {
      status = typeof e?.status === "number" ? e.status : null;
      sinConexion = e instanceof Anthropic.APIConnectionError; // la red falló; cualquier otro error sin estado = respuesta ilegible
    }
    if (status !== null && status >= 400) {
      c.libro.anular(id, `HTTP ${status}`); // los errores HTTP no se facturan
      if ([400, 401, 403, 404, 413, 422].includes(status)) throw new ErrorFatal(`La API respondió HTTP ${status} (${rol}, ${modelo}). Se detiene todo, sin reintentos.`);
      if (TRANSITORIOS.has(status) && intento < 3) { await espera(c.modo === "real" ? 2000 * intento : 5); continue; }
      return { errorApi: true };
    }
    if (!datos?.usage) {
      // Sin respuesta legible (red cortada, cuerpo truncado): pudo cobrarse. La reserva queda comprometida.
      // Solo se reintenta un fallo de conexión; una respuesta ilegible pudo cobrarse y no se repite.
      if (sinConexion && intento < 3) { await espera(c.modo === "real" ? 2000 * intento : 5); continue; }
      throw new LlamadaIncierta(`La llamada (${rol}, ${modelo}) no devolvió una respuesta legible${status ? ` (HTTP ${status})` : ""}. Puede haberse cobrado: su reserva ${id} queda como gasto comprometido.`);
    }
    const costo = costoUSD(cuerpo.model, datos.usage);
    guardarCache({ clave, modo: c.modo, etapa: estado.etapa, genesis: estado.genesis, rol, modelo, reservaId: id, costoUSD: Math.round(costo * 1e6) / 1e6, uso: datos.usage, respuesta: datos });
    c.libro.liquidar(id, costo, datos.usage); // si supera la reserva, lo registra y lanza SobrecostoDetectado
    registro.costoUSD += costo; registro.costoOriginalUSD += costo; registro.uso.push(datos.usage);
    return interpretar(datos);
  }
  return { errorApi: true };
}

function interpretar(datos) {
  if (datos.stop_reason === "refusal") return { rechazo: true, datos };
  if (datos.stop_reason === "schema_enforcement_failed") return { datos: { ...datos, content: [] } };
  return { datos };
}

// ── Esquemas y validador ─────────────────────────────────────────────
export function validarEsquema(v, s, ruta = "$") {
  const tipo = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
  const esperado = s.type === "integer" ? "number" : s.type;
  if (esperado && tipo !== esperado) throw new Error(`${ruta}: se esperaba ${s.type}, llegó ${tipo}`);
  if (s.type === "integer" && !Number.isInteger(v)) throw new Error(`${ruta}: se esperaba un entero`);
  if (s.enum && !s.enum.includes(v)) throw new Error(`${ruta}: valor fuera de ${JSON.stringify(s.enum)}`);
  if (s.minimum !== undefined && v < s.minimum) throw new Error(`${ruta}: menor que ${s.minimum}`);
  if (s.maximum !== undefined && v > s.maximum) throw new Error(`${ruta}: mayor que ${s.maximum}`);
  if (tipo === "object") {
    for (const k of s.required ?? []) if (!(k in v)) throw new Error(`${ruta}: falta ${k}`);
    for (const [k, x] of Object.entries(v)) {
      if (!s.properties?.[k]) { if (s.additionalProperties === false) throw new Error(`${ruta}: campo no permitido ${k}`); continue; }
      validarEsquema(x, s.properties[k], `${ruta}.${k}`);
    }
  }
  if (tipo === "array") v.forEach((x, i) => validarEsquema(x, s.items, `${ruta}[${i}]`));
}

const obj = (properties) => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
const nota = { type: "integer", minimum: 1, maximum: 10 };
export const CRITERIOS = ["claridad", "completitud", "adecuacionIA", "fidelidad", "utilidad"];
export const ESQUEMAS = {
  constructor: obj({ prompt: { type: "string" }, cambios: { type: "array", items: { type: "string" } } }),
  critico: obj({ veredicto: { type: "string", enum: ["aprobar", "objeciones"] }, objeciones: { type: "array", items: obj({ texto: { type: "string" }, bloqueante: { type: "boolean" } }) } }),
  verificador: obj({ resuelto: { type: "boolean" }, pendientes: { type: "array", items: { type: "string" } } }),
  juez: obj({
    evaluaciones: { type: "array", items: obj({ etiqueta: { type: "string", enum: ["X", "Y", "Z"] }, ...Object.fromEntries(CRITERIOS.map((k) => [k, nota])), comentario: { type: "string" } }) },
    ranking: { type: "array", items: { type: "string", enum: ["X", "Y", "Z"] } },
  }),
};
export const total = (e) => CRITERIOS.reduce((n, k) => n + e[k], 0);

// ── Bloques protegidos ───────────────────────────────────────────────
// Partes del prompt base que los agentes NO pueden reescribir: instrucciones de humanización y protección facial.
const PATRONES_BLOQUE = [/\n\nINSTRUCCIONES DE HUMANIZACIÓN[\s\S]*?(?=\n\n|$)/, /\n\n\[FACE PRESERVATION[\s\S]*?\]/];
export function separarBloque(prompt) {
  const bloques = [];
  let cuerpo = prompt;
  for (const re of PATRONES_BLOQUE) {
    const m = cuerpo.match(re);
    if (m) { const marca = `{{BLOQUE_PROTEGIDO_${bloques.length + 1}}}`; bloques.push({ marca, texto: m[0].trim() }); cuerpo = cuerpo.replace(m[0], `\n\n${marca}`); }
  }
  return { cuerpo, bloque: bloques };
}
export function unirBloque(prompt, bloques) {
  return bloques.reduce((p, b) => p.replace(b.marca, b.texto), prompt);
}
export function verificarMarcas(prompt, bloques) {
  for (const b of bloques) {
    const n = prompt.split(b.marca).length - 1;
    if (n !== 1) throw new Error(`El marcador ${b.marca} aparece ${n} veces (debe aparecer exactamente una).`);
  }
}

// ── Instrucciones de los agentes ─────────────────────────────────────
const COMUN = "Trabajas en EchoForge AI, un generador de prompts para estudiantes y profesionales hispanohablantes. Escribe en español salvo que el prompt base esté en otro idioma. Los marcadores {{BLOQUE_PROTEGIDO_n}} representan texto obligatorio que se insertará después: consérvalos exactamente una vez cada uno y no los describas ni los modifiques. No inventes datos del usuario.";
export const SISTEMA = {
  constructor: `${COMUN}\nEres el constructor. Recibes un prompt base generado por plantilla y los datos del caso. Devuelve una versión mejorada, lista para pegar en la IA destino: más clara, completa y adaptada a esa IA, sin perder nada de lo que pidió el usuario. Si recibes objeciones de un crítico, resuélvelas todas. En "cambios" resume en frases cortas lo que mejoraste.`,
  critico: `${COMUN}\nEres el crítico. Revisa el prompt propuesto frente al prompt base y los datos del caso. Señala solo problemas reales: requisitos del usuario perdidos o alterados, instrucciones ambiguas o contradictorias, mala adaptación a la IA destino, marcadores alterados. Marca como bloqueante lo que haría fallar la tarea. Si no hay problemas, veredicto "aprobar" y lista vacía.`,
  verificador: `${COMUN}\nEres el verificador. Comprueba si la versión corregida resuelve cada objeción bloqueante. "resuelto" es true solo si todas quedaron resueltas; en "pendientes" lista las que no.`,
  juez: `Eres un evaluador independiente y ciego de prompts. Recibes la tarea del usuario y tres prompts (X, Y, Z) en orden aleatorio; no sabes cómo se produjo cada uno ni con qué modelo. Califica cada uno de 1 a 10 en: claridad, completitud (cubre todo lo pedido), adecuacionIA (aprovecha la IA destino), fidelidad (no inventa ni cambia lo pedido) y utilidad (qué tan buen resultado obtendría el usuario). Sé exigente y consistente; no premies la longitud por sí misma. Devuelve también el ranking del mejor al peor.`,
};
