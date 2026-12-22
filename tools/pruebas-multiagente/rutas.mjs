// Rutas de agentes del Modo Inteligente y evaluador ciego.
//   escalonada ("Haiku primero"): modelos según la dificultad del caso; si el crítico pone objeciones bloqueantes,
//     la ronda 2 la hace un constructor un nivel más capaz y la comprueba el verificador.
//   referencia: todo con Opus 5.5.
import { llamar, ESQUEMAS, SISTEMA, verificarMarcas, unirBloque, ERRORES_QUE_DETIENEN } from "./nucleo.mjs";

export const RUTAS = {
  escalonada: {
    baja: { constructor: ["haiku", "low"], critico: ["haiku", "low"], verificadorR2: ["haiku", "low"] },
    media: { constructor: ["haiku", "low"], critico: ["sonnet", "low"], verificadorR2: ["sonnet", "low"] },
    alta: { constructor: ["sonnet", "low"], critico: ["opus", "low"], verificadorR2: ["opus", "low"] },
  },
  referencia: { constructor: ["opus", "medium"], critico: ["opus", "medium"], verificadorR2: ["opus", "medium"] },
};
const ESCALAR = { haiku: "sonnet", sonnet: "opus", opus: "opus" };
export const MAX_TOKENS = { constructor: 4000, critico: 1500, verificador: 800, juez: 2000 };
const CODIGOS_TECNICOS = new Set(["ERROR_API", "MAX_TOKENS", "SALIDA_INVALIDA"]);

const datosCaso = (caso) => `CASO: ${caso.id}\nCategoría: ${caso.cat} · IA destino: ${caso.ia}\nDatos que dio el usuario:\n${Object.values(caso.camposUsuario).filter(Boolean).map((v) => `- ${v}`).join("\n")}`;
const bloquePrompt = (titulo, p) => `${titulo}:\n${p}\n=== FIN DEL ${titulo} ===`;

/** Ejecuta una ruta. Devuelve { estado, entregado, pasos, errorTecnico, motivo }. Los errores inesperados se propagan. */
export async function ejecutarRuta(nombre, caso, rutaOverride) {
  const ruta = rutaOverride ?? (nombre === "referencia" ? RUTAS.referencia : RUTAS.escalonada[caso.dificultad]);
  const pasos = [];
  const base = caso.promptBaseSinBloque;
  const marcas = caso.bloque;
  const validarPrompt = (s) => verificarMarcas(s.prompt, marcas);
  const fin = (estado, prompt, extra = {}) => ({ ruta: nombre, estado, entregado: { prompt: unirBloque(prompt, marcas) }, pasos, errorTecnico: false, ...extra });
  const fallo = (r, paso) => CODIGOS_TECNICOS.has(r.codigo)
    ? { ruta: nombre, estado: "fallo-tecnico", entregado: null, pasos, errorTecnico: true, motivo: `${paso}: ${r.codigo}` }
    : fin("degradado", base, { motivo: `${paso}: ${r.codigo}` }); // rechazo por seguridad: se entrega el prompt base, sin reintentar

  const paso = async (rol, [modelo, esfuerzo], mensaje, esquema, validar, nombrePaso = rol) => {
    const r = await llamar({ rol: nombrePaso, modelo, esfuerzo, maxTokens: MAX_TOKENS[rol], sistema: SISTEMA[rol], mensaje, esquema, validar });
    pasos.push({ paso: nombrePaso, modelo, esfuerzo, ok: r.ok, codigo: r.codigo ?? null, costoUSD: r.registro.costoUSD, costoOriginalUSD: r.registro.costoOriginalUSD, reutilizada: r.registro.reutilizada, intentos: r.registro.intentos });
    return r;
  };

  const c1 = await paso("constructor", ruta.constructor, `${datosCaso(caso)}\n\n${bloquePrompt("PROMPT BASE", base)}`, ESQUEMAS.constructor, validarPrompt);
  if (!c1.ok) return fallo(c1, "constructor");
  const cr = await paso("critico", ruta.critico, `${datosCaso(caso)}\n\n${bloquePrompt("PROMPT BASE", base)}\n\n${bloquePrompt("PROMPT PROPUESTO", c1.salida.prompt)}`, ESQUEMAS.critico);
  if (!cr.ok) return fallo(cr, "critico");
  const bloqueantes = cr.salida.objeciones.filter((o) => o.bloqueante);
  if (cr.salida.veredicto === "aprobar" || !bloqueantes.length) return fin("aprobado", c1.salida.prompt, { objeciones: cr.salida.objeciones });

  const lista = bloqueantes.map((o, i) => `${i + 1}. ${o.texto}`).join("\n");
  const modeloR2 = [ESCALAR[ruta.constructor[0]], ruta.constructor[1]];
  const c2 = await paso("constructor", modeloR2, `${datosCaso(caso)}\n\n${bloquePrompt("PROMPT BASE", base)}\n\n${bloquePrompt("PROMPT PROPUESTO", c1.salida.prompt)}\n\nOBJECIONES DEL CRÍTICO (resuélvelas todas):\n${lista}`, ESQUEMAS.constructor, validarPrompt, "corrector");
  if (!c2.ok) return fallo(c2, "corrector");
  const v = await paso("verificador", ruta.verificadorR2, `${datosCaso(caso)}\n\nOBJECIONES BLOQUEANTES:\n${lista}\n\n${bloquePrompt("VERSIÓN CORREGIDA", c2.salida.prompt)}`, ESQUEMAS.verificador, null, "verificadorR2");
  if (!v.ok) return fallo(v, "verificadorR2");
  if (v.salida.resuelto) return fin("corregido", c2.salida.prompt, { objeciones: cr.salida.objeciones });
  return fin("degradado", base, { motivo: "objeciones sin resolver tras la ronda 2", objeciones: cr.salida.objeciones, pendientes: v.salida.pendientes });
}

/** Evaluación ciega de tres versiones (X, Y, Z) por un juez. */
export async function evaluar(caso, vers, modelo, esfuerzo) {
  const mensaje = `${datosCaso(caso)}\n\n${vers.map((v) => bloquePrompt(`PROMPT ${v.etiqueta}`, v.prompt)).join("\n\n")}`;
  const validar = (s) => {
    const et = s.evaluaciones.map((e) => e.etiqueta).sort().join("");
    if (et !== "XYZ" || [...s.ranking].sort().join("") !== "XYZ") throw new Error("El juez debe evaluar y ordenar X, Y y Z exactamente una vez.");
  };
  const r = await llamar({ rol: `juez-${modelo}`, modelo, esfuerzo, maxTokens: MAX_TOKENS.juez, sistema: SISTEMA.juez, mensaje, esquema: ESQUEMAS.juez, validar });
  return { ...r, registro: { ...r.registro, modelo, esfuerzo } };
}

export { ERRORES_QUE_DETIENEN };
