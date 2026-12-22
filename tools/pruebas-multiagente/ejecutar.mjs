// Ejecuta la etapa comparativa caso por caso.
//
//   node ejecutar.mjs --modo=simulado [--casos=P1-...,P2-...] [--sustituir=rol:modelo:nivel]
//   node ejecutar.mjs --modo=real     [--casos=...] [--sustituir=...] [--acceso-por-proxy] [--reintentar-inciertas]
//
// --modo es OBLIGATORIO. Cada modo usa su carpeta: datos/simulado/ o datos/real/ (libro, respuestas y resultados).
// Modo real: libro iniciado a mano (node libro.mjs iniciar ...), datos/real/ sin cambios pendientes de commit,
// acceso a la API (ANTHROPIC_API_KEY o --acceso-por-proxy) y la frase con su código de un solo uso, escrita en la
// terminal o en CONFIRMACION_GASTO_REAL. El código cambia con cada evento del libro: una frase vieja no sirve.
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { CASOS } from "./casos.mjs";
import { configurar, estadoGasto, fraseEsperada, autorizarGastoReal, separarBloque, total, ERRORES_QUE_DETIENEN } from "./nucleo.mjs";
import { dirCanonico } from "./libro.mjs";
import { ejecutarRuta, evaluar, RUTAS } from "./rutas.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split("=")).map(([k, ...v]) => [k, v.join("=") || true]));
const salir = (codigo, msg) => { console.error(msg); process.exit(codigo); };
const CODIGOS = { PresupuestoAgotado: 7, LibroInvalido: 3, BloqueoOcupado: 4, ErrorFatal: 8, LlamadaIncierta: 9, CacheInvalida: 3, GastoNoAutorizado: 5, SobrecostoDetectado: 8 };

// 1. Argumentos
if (args.modo !== "simulado" && args.modo !== "real") salir(2, `✖ Falta --modo=simulado o --modo=real (recibido: ${JSON.stringify(args.modo ?? null)}).`);
const MODO = args.modo;
const SUST = typeof args.sustituir === "string" ? args.sustituir.split(":") : null;
if (SUST && !(RUTAS.escalonada.baja[SUST[0]] && ["haiku", "sonnet", "opus"].includes(SUST[1]) && ["low", "medium", "high", undefined].includes(SUST[2]))) salir(2, `✖ --sustituir inválido: ${args.sustituir}`);
const filtro = typeof args.casos === "string" ? args.casos.split(",") : null;
if (filtro) for (const id of filtro) if (!CASOS.some((c) => c.id === id)) salir(2, `✖ Caso desconocido: ${id}`);

// 2. Configuración (las carpetas alternativas solo existen en el entorno de pruebas; el núcleo lo verifica)
const ENTORNO_PRUEBA = process.env.PRUEBAS_ENTORNO_DE_PRUEBA === "1";
let cfg;
try {
  cfg = configurar({ modo: MODO, reintentarInciertas: !!args["reintentar-inciertas"],
    ...(process.env.PRUEBAS_DIR_DATOS ? { dir: process.env.PRUEBAS_DIR_DATOS, dirAnclas: process.env.PRUEBAS_DIR_ANCLAS } : {}) });
} catch (e) { salir(2, `✖ ${e.message}`); }

// 3. Bloqueo exclusivo y libro válido (nunca asume gasto cero)
try { cfg.libro.bloquear(); } catch (e) { salir(4, `✖ ${e.message}`); }
const r = cfg.libro.rutas;
if (MODO === "simulado" && !fs.existsSync(r.diario) && !fs.existsSync(r.ancla) && !fs.existsSync(r.externa)) {
  cfg.libro.iniciar({ etapa: "simulacion", presupuestoUSD: 12.6 }); // solo el libro simulado se crea solo, y solo si nunca existió
}
let estado;
try { estado = estadoGasto(); } catch (e) { salir(3, `✖ ${e.message}`); }

// 4. Modo real: libro versionado, acceso y confirmación
if (MODO === "real" && !ENTORNO_PRUEBA) {
  let pendiente = "";
  try { pendiente = execFileSync("git", ["status", "--porcelain", "--", dirCanonico("real")], { encoding: "utf8" }).trim(); }
  catch { salir(3, "✖ No se pudo consultar git: el libro real debe estar versionado."); }
  if (pendiente) salir(3, `✖ datos/real/ tiene cambios sin commit:\n${pendiente}\nHaz commit y push del libro de la etapa anterior antes de gastar más.`);
}
const RAIZ = cfg.resultados + path.sep;
const DIR = SUST ? path.join(cfg.resultados, `sustitucion-${SUST[0]}-${SUST[1]}`) + path.sep : RAIZ;
fs.mkdirSync(DIR, { recursive: true });
const pendientes = CASOS.filter((c) => (!filtro || filtro.includes(c.id)) && !fs.existsSync(`${DIR}${c.id}.json`));
console.log([
  `Modo: ${MODO.toUpperCase()} · etapa ${estado.etapa}`,
  `Presupuesto autorizado: US$ ${estado.presupuestoUSD.toFixed(2)} (límite operativo US$ ${estado.limiteUSD.toFixed(2)})`,
  `Gastado: US$ ${estado.gastadoUSD.toFixed(4)} · comprometido: US$ ${estado.comprometidoUSD.toFixed(4)} · disponible: US$ ${(estado.limiteUSD - estado.totalUSD).toFixed(4)}`,
  `Casos por ejecutar: ${pendientes.length ? pendientes.map((c) => c.id).join(", ") : "ninguno"}${SUST ? ` · sustitución ${SUST.join(":")}` : ""}`,
].join("\n"));
if (MODO === "real" && pendientes.length) {
  if (!process.env.ANTHROPIC_API_KEY && !args["acceso-por-proxy"]) salir(5, "✖ Modo real sin acceso declarado: define ANTHROPIC_API_KEY o usa --acceso-por-proxy. No se hizo ninguna llamada.");
  const frase = fraseEsperada();
  let respuesta = process.env.CONFIRMACION_GASTO_REAL ?? null;
  if (respuesta === null) {
    if (!process.stdin.isTTY) salir(5, `✖ Modo real sin confirmación. En una terminal interactiva escribe la frase, o define CONFIRMACION_GASTO_REAL="${frase}" solo para esta ejecución. No se hizo ninguna llamada.`);
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    respuesta = await rl.question(`\n⚠️  Esto GASTA DINERO REAL en la API de Anthropic. Para continuar escribe exactamente:\n${frase}\n> `);
    rl.close();
  }
  try { autorizarGastoReal(respuesta); } catch (e) { salir(5, `✖ ${e.message}`); }
  console.log("✔ Confirmación aceptada y registrada en el libro.");
}

// 5. Ejecución
const azarDe = (id) => { let s = parseInt(crypto.createHash("sha256").update(id).digest("hex").slice(0, 8), 16); return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); };
const costo = (ruta) => ruta.pasos.reduce((n, p) => n + p.costoOriginalUSD, 0);
let codigoSalida = 0;
for (const c of pendientes) {
  const archivo = `${DIR}${c.id}.json`;
  const { cuerpo, bloque } = separarBloque(c.promptBase);
  const caso = { ...c, promptBaseSinBloque: cuerpo, bloque };
  try {
    let ref;
    if (SUST) {
      const previo = `${RAIZ}${c.id}.json`;
      if (!fs.existsSync(previo)) { console.log(`⏭  ${c.id}: sin resultado de referencia previo en modo ${MODO}; se omite la sustitución`); continue; }
      const anterior = JSON.parse(fs.readFileSync(previo, "utf8"));
      if (anterior.modo !== MODO || anterior.etapa !== estado.etapa) throw new Error(`El resultado previo de ${c.id} no es del modo ${MODO} y la etapa ${estado.etapa}`);
      ref = anterior.referencia;
    }
    const rutaEsc = SUST ? { ...RUTAS.escalonada[c.dificultad], [SUST[0]]: [SUST[1], SUST[2] || "low"] } : null;
    const esc = await ejecutarRuta("escalonada", caso, rutaEsc);
    ref ??= await ejecutarRuta("referencia", caso);
    if (esc.errorTecnico || ref.errorTecnico) { // fallo técnico: no es un dato de calidad; no se guarda
      console.log(`⚠️  ${c.id}: fallo técnico (${esc.motivo ?? ref.motivo}); no se guarda. Las llamadas ya pagadas quedan en caché y no se repetirán.`);
      codigoSalida = 6; continue;
    }
    const azar = azarDe(c.id); // orden ciego estable por caso
    const vers = [{ var: "base", prompt: c.promptBase }, { var: "escalonada", prompt: esc.entregado.prompt }, { var: "referencia", prompt: ref.entregado.prompt }]
      .map((v) => ({ ...v, r: azar() })).sort((a, b) => a.r - b.r).map((v, i) => ({ var: v.var, prompt: v.prompt, etiqueta: "XYZ"[i] }));
    const jOpus = await evaluar(caso, vers, "opus", "medium");
    const jSonnet = await evaluar(caso, vers, "sonnet", "low");
    const puntua = (j) => j.ok ? Object.fromEntries(vers.map((v) => { const e = j.salida.evaluaciones.find((x) => x.etiqueta === v.etiqueta); return [v.var, total(e)]; })) : null;
    const ranking = (j) => j.ok ? j.salida.ranking.map((et) => vers.find((v) => v.etiqueta === et).var) : null;
    const resultado = { modo: MODO, etapa: estado.etapa, sustitucion: SUST ? SUST.join(":") : null,
      caso: { id: c.id, cat: c.cat, ia: c.ia, dificultad: c.dificultad, foco: c.foco, campos: c.camposUsuario },
      promptBase: c.promptBase, escalonada: esc, referencia: ref, referenciaReutilizada: !!SUST, ciego: vers.map(({ var: v, etiqueta }) => ({ var: v, etiqueta })),
      juezOpus: { puntuaciones: puntua(jOpus), ranking: ranking(jOpus), detalle: jOpus.ok ? jOpus.salida : jOpus.codigo, registro: jOpus.registro },
      juezSonnet: { puntuaciones: puntua(jSonnet), ranking: ranking(jSonnet), detalle: jSonnet.ok ? jSonnet.salida : jSonnet.codigo, registro: jSonnet.registro } };
    const tmp = `${archivo}.tmp-${process.pid}`; fs.writeFileSync(tmp, JSON.stringify(resultado, null, 1)); fs.renameSync(tmp, archivo);
    const g = estadoGasto();
    console.log(`✅ ${c.id} [${c.dificultad}] escalonada ${esc.estado} US$${costo(esc).toFixed(4)} | referencia ${SUST ? "reutilizada" : `${ref.estado} US$${costo(ref).toFixed(4)}`} | juez Opus ${JSON.stringify(resultado.juezOpus.puntuaciones)} | juez Sonnet ${JSON.stringify(resultado.juezSonnet.puntuaciones)} | gastado US$${g.gastadoUSD.toFixed(4)} + comprometido US$${g.comprometidoUSD.toFixed(4)}`);
  } catch (e) {
    if (ERRORES_QUE_DETIENEN.includes(e.name)) { console.error(`🛑 Detenido en ${c.id}: ${e.message}`); codigoSalida = CODIGOS[e.name]; break; }
    console.error(`❌ ${c.id}: error inesperado, se detiene todo.\n${e.stack}`); codigoSalida = 1; break;
  }
}
try { const g = estadoGasto(); console.log(`Libro ${MODO}: gastado US$ ${g.gastadoUSD.toFixed(4)} · comprometido US$ ${g.comprometidoUSD.toFixed(4)} · límite US$ ${g.limiteUSD.toFixed(2)}`); }
catch (e) { console.error(`✖ ${e.message}`); codigoSalida ||= 3; }
if (MODO === "real" && !ENTORNO_PRUEBA) console.log("Recuerda: commit y push de datos/real/ ahora (el libro es la memoria del gasto).");
process.exit(codigoSalida);
