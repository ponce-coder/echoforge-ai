// API simulada (costo 0). Sustituye a la red en modo simulado: devuelve objetos Response como los de la API real,
// así que el modo simulado ejercita exactamente el mismo cliente, reservas, caché y reintentos que el modo real.
//
// SIM_ESCENARIO (predeterminado "objeciones") y SIM_ROL (rol afectado; vacío = todos):
//   objeciones   el crítico pone una objeción bloqueante y la ronda 2 la resuelve
//   aprobar      el crítico aprueba a la primera
//   escalar      la objeción no se resuelve en la ronda 2 (resultado degradado)
//   transitorio  la primera llamada de cada rol responde 529 y la siguiente funciona
//   red / red_persistente            la conexión se corta (una vez / siempre)
//   cuerpo_ilegible                  HTTP 200 con el cuerpo truncado
//   max_tokens / max_tokens_persistente
//   json_invalido / json_invalido_persistente
//   rechazo                          stop_reason "refusal"
//   http400 / http401 / http403      error definitivo
//   sobrecosto                       usage inflado por encima del peor caso reservado
// SIM_LATENCIA_MS emula la latencia de la API.
import crypto from "node:crypto";

const ROLES = { constructor: "Eres el constructor", critico: "Eres el crítico", verificador: "Eres el verificador", juez: "evaluador independiente" };
const rolDe = (sistema) => Object.entries(ROLES).find(([, t]) => sistema.includes(t))?.[0] ?? "desconocido";
const hashNum = (s) => parseInt(crypto.createHash("sha256").update(s).digest("hex").slice(0, 8), 16);

function respuestaJSON(status, cuerpo) {
  return new Response(typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json", "request-id": `sim-${Date.now()}` } });
}

function contenido(rol, cuerpo, escenario) {
  const msg = cuerpo.messages[0].content;
  const caso = msg.match(/CASO: (\S+)/)?.[1] ?? "?";
  if (rol === "constructor") {
    const base = msg.split("PROMPT BASE:\n")[1]?.split("\n=== FIN DEL PROMPT BASE ===")[0] ?? "";
    const objeciones = msg.includes("OBJECIONES DEL CRÍTICO");
    return { prompt: `${base}\n\n[Versión ${objeciones ? "corregida" : "mejorada"} (simulada) para ${caso}]`, cambios: ["Estructura más clara (simulado)"] };
  }
  if (rol === "critico") {
    if (escenario === "aprobar") return { veredicto: "aprobar", objeciones: [] };
    return { veredicto: "objeciones", objeciones: [{ texto: "Falta precisar el formato de entrega (simulado).", bloqueante: true }, { texto: "Podría mencionar la audiencia (simulado).", bloqueante: false }] };
  }
  if (rol === "verificador") return escenario === "escalar" ? { resuelto: false, pendientes: ["Formato de entrega (simulado)"] } : { resuelto: true, pendientes: [] };
  if (rol === "juez") {
    const etiquetas = ["X", "Y", "Z"];
    const evaluaciones = etiquetas.map((e) => {
      const h = hashNum(msg + e + cuerpo.model);
      const v = (k) => 5 + ((h >>> k) % 5);
      return { etiqueta: e, claridad: v(1), completitud: v(3), adecuacionIA: v(5), fidelidad: v(7), utilidad: v(9), comentario: "Evaluación simulada." };
    });
    const ranking = [...evaluaciones].sort((a, b) => (b.claridad + b.completitud + b.adecuacionIA + b.fidelidad + b.utilidad) - (a.claridad + a.completitud + a.adecuacionIA + a.fidelidad + a.utilidad)).map((e) => e.etiqueta);
    return { evaluaciones, ranking };
  }
  return {};
}

/** Crea un fetch simulado con su propio contador de llamadas por rol. */
export function crearFetchSimulado({ escenario = process.env.SIM_ESCENARIO || "objeciones", rolAfectado = process.env.SIM_ROL || "", latenciaMs = Number(process.env.SIM_LATENCIA_MS || 0) } = {}) {
  const contador = new Map();
  return async (_url, init) => {
    if (latenciaMs) await new Promise((r) => setTimeout(r, latenciaMs));
    const cuerpo = JSON.parse(init.body);
    const rol = rolDe(cuerpo.system);
    const n = (contador.get(rol) ?? 0) + 1; contador.set(rol, n);
    const afecta = !rolAfectado || rolAfectado === rol;
    const esc = afecta ? escenario : "objeciones";
    if (esc === "red" && n === 1) throw new TypeError("fetch failed (simulado)");
    if (esc === "red_persistente") throw new TypeError("fetch failed (simulado)");
    if (esc === "transitorio" && n === 1) return respuestaJSON(529, { type: "error", error: { type: "overloaded_error", message: "simulado" } });
    for (const s of [400, 401, 403]) if (esc === `http${s}`) return respuestaJSON(s, { type: "error", error: { type: "invalid_request_error", message: "simulado" } });
    const salida = contenido(rol, cuerpo, esc);
    let texto = JSON.stringify(salida), stop = "end_turn";
    if ((esc === "max_tokens" && n === 1) || esc === "max_tokens_persistente") { texto = texto.slice(0, 20); stop = "max_tokens"; }
    if ((esc === "json_invalido" && n === 1) || esc === "json_invalido_persistente") texto = `Claro, aquí está: ${texto.slice(0, 30)}`;
    if (esc === "rechazo") { texto = ""; stop = "refusal"; }
    const caracteres = cuerpo.system.length + cuerpo.messages[0].content.length;
    const usage = { input_tokens: Math.ceil(caracteres / 4), output_tokens: Math.ceil(texto.length / 4) + 20, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
    if (esc === "sobrecosto") usage.output_tokens = cuerpo.max_tokens * 3;
    const datos = { id: `msg_sim_${n}`, type: "message", role: "assistant", model: cuerpo.model, content: texto ? [{ type: "text", text: texto }] : [], stop_reason: stop, stop_details: stop === "refusal" ? { type: "refusal", category: null, explanation: "simulado" } : null, usage };
    if (esc === "cuerpo_ilegible") return respuestaJSON(200, JSON.stringify(datos).slice(0, 40));
    return respuestaJSON(200, datos);
  };
}
