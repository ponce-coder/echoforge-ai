// Comprobaciones adversariales de las protecciones de gasto. Sin API y sin costo:
// todo ocurre en carpetas temporales del sistema, con la red real BLOQUEADA y una API simulada.
//   node probar-protecciones.mjs
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.PRUEBAS_ENTORNO_DE_PRUEBA = "1";
delete process.env.CONFIRMACION_GASTO_REAL; delete process.env.SIM_ESCENARIO; delete process.env.SIM_ROL;
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { configurar, llamar, autorizarGastoReal, fraseEsperada, estadoGasto, ESQUEMAS, SISTEMA, peorCasoUSD, construirCuerpo } = await import("./nucleo.mjs");
const { crearFetchSimulado } = await import("./simulador.mjs");

const TMP = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "pruebas-protecciones-"));
process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
let ok = 0, fallos = 0, n = 0;
const comprobar = (cond, desc) => { if (cond) { ok++; console.log(`✔ ${desc}`); } else { fallos++; console.log(`✖ ${desc}`); } };
const lanza = async (fn, nombre) => { try { await fn(); return false; } catch (e) { return e.name === nombre ? true : (console.log(`   (lanzó ${e.name}: ${e.message})`), false); } };

/** Entorno aislado: carpetas nuevas, libro iniciado y API simulada que cuenta las peticiones. */
function entorno({ modo = "real", escenario = "aprobar", presupuesto = 12.6, iniciar = true, previo = 0 } = {}) {
  const base = path.join(TMP, `e${++n}`);
  const contador = { peticiones: 0 };
  const sim = crearFetchSimulado({ escenario });
  const fetchPrueba = async (u, i) => { contador.peticiones++; return sim(u, i); };
  const opciones = { modo, dir: path.join(base, "datos"), dirAnclas: path.join(base, "anclas"), ...(modo === "real" ? { fetchPrueba } : {}) };
  const cfg = configurar(opciones);
  cfg.libro.bloquear();
  if (iniciar) cfg.libro.iniciar({ etapa: "M1", presupuestoUSD: presupuesto, gastoConsolaPrevioUSD: modo === "real" ? previo : null });
  return { cfg, contador, base, opciones, reconfigurar: (extra = {}) => { cfg.libro.liberar(); const c2 = configurar({ ...opciones, ...extra }); c2.libro.bloquear(); return c2; } };
}
const peticion = (extra = {}) => ({ rol: "critico", modelo: "haiku", esfuerzo: "low", maxTokens: 400, sistema: SISTEMA.critico, mensaje: "CASO: T1\nRevisa esto.", esquema: ESQUEMAS.critico, ...extra });
const cerrar = (e) => e.cfg.libro.liberar();

// ── 1. Inicio del libro ──────────────────────────────────────────────
{
  const e = entorno({ iniciar: false });
  comprobar(await lanza(() => e.cfg.libro.iniciar({ etapa: "M1", presupuestoUSD: 12.61, gastoConsolaPrevioUSD: 0 }), "LibroInvalido"), "Libro real: presupuesto mayor a US$ 12.60 rechazado");
  comprobar(await lanza(() => e.cfg.libro.iniciar({ etapa: "M1", presupuestoUSD: 12.6 }), "LibroInvalido"), "Libro real: exige declarar el gasto previo de la consola");
  const est = e.cfg.libro.iniciar({ etapa: "M1", presupuestoUSD: 12.6, gastoConsolaPrevioUSD: 2.5 });
  comprobar(Math.abs(est.presupuestoUSD - 10.1) < 1e-9, "Libro real: el gasto previo de la consola se descuenta del presupuesto");
  comprobar(await lanza(() => e.cfg.libro.iniciar({ etapa: "M2", presupuestoUSD: 12.6, gastoConsolaPrevioUSD: 0 }), "LibroInvalido"), "Un libro existente nunca se reinicia");
  cerrar(e);
}

// ── 2. Integridad del diario y de las anclas ─────────────────────────
async function conGasto() {
  const e = entorno();
  autorizarGastoReal(fraseEsperada());
  await llamar(peticion()); await llamar(peticion({ mensaje: "CASO: T2\nOtra." }));
  return e;
}
{
  const e = await conGasto(); const r = e.cfg.libro.rutas;
  const lineas = fs.readFileSync(r.diario, "utf8").split("\n").filter(Boolean);
  const liq = lineas.findIndex((l) => JSON.parse(l).tipo === "liquidacion");
  const alterada = lineas.map((l, i) => (i === liq ? l.replace(/"costoUSD":[0-9.e-]+/, '"costoUSD":0') : l));
  fs.writeFileSync(r.diario, alterada.join("\n") + "\n");
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Diario con un costo modificado: detectado");
  fs.writeFileSync(r.diario, lineas.join("\n") + "\n");
  fs.writeFileSync(r.diario, lineas.slice(0, -1).join("\n") + "\n");
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Diario recortado (eventos borrados): detectado por las anclas");
  fs.writeFileSync(r.diario, lineas.join("\n") + "\n");
  fs.writeFileSync(r.diario, lineas.join("\n") + "\n{\"n\":");
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Línea incompleta al final: detenido");
  const msg = e.cfg.libro.reparar();
  comprobar(/eliminó/.test(msg) && e.cfg.libro.leer().eventos === lineas.length, "reparar elimina solo la línea incompleta y el libro vuelve a ser válido");
  fs.rmSync(r.diario);
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Diario borrado con anclas presentes: detectado (nunca asume gasto cero)");
  cerrar(e);
}
{
  const e = await conGasto(); const r = e.cfg.libro.rutas;
  fs.rmSync(r.externa);
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Ancla externa borrada: detenido (M5)");
  cerrar(e);
}
{
  const e = entorno(); autorizarGastoReal(fraseEsperada()); await llamar(peticion()); const r = e.cfg.libro.rutas;
  const copiaD = fs.readFileSync(r.diario), copiaA = fs.readFileSync(r.ancla);
  await llamar(peticion({ mensaje: "CASO: T3\nMás gasto." }));
  fs.writeFileSync(r.diario, copiaD); fs.writeFileSync(r.ancla, copiaA);
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Volver a una copia anterior del libro (diario + ancla local): rechazado por el ancla externa");
  cerrar(e);
}
{
  const e = await conGasto(); const r = e.cfg.libro.rutas;
  const otro = entorno(); const diarioAjeno = fs.readFileSync(otro.cfg.libro.rutas.diario); cerrar(otro);
  fs.writeFileSync(r.diario, diarioAjeno);
  const c = configurar(e.opciones);
  comprobar(await lanza(() => c.libro.leer(), "LibroInvalido"), "Diario sustituido por otro libro: rechazado (génesis distinta)");
}
{
  const e = await conGasto(); const r = e.cfg.libro.rutas;
  const lineas = fs.readFileSync(r.diario, "utf8").split("\n").filter(Boolean);
  const ancla = JSON.parse(fs.readFileSync(r.ancla, "utf8"));
  const pen = JSON.parse(lineas.at(-2));
  fs.writeFileSync(r.ancla, JSON.stringify({ ...ancla, n: pen.n, hash: pen.hash }));
  const est = e.cfg.libro.leer();
  comprobar(est.eventos === lineas.length && JSON.parse(fs.readFileSync(r.ancla, "utf8")).n === lineas.length - 1, "Ancla atrasada un evento (corte antes de actualizarla): se acepta y se actualiza");
  cerrar(e);
}
{
  // Falsificación con la cadena recalculada: presupuesto de US$ 500
  const e = entorno(); const r = e.cfg.libro.rutas;
  const ev = JSON.parse(fs.readFileSync(r.diario, "utf8"));
  const resto = { ...ev }; delete resto.hash; resto.datos.presupuestoUSD = 500;
  const nuevo = { ...resto, hash: crypto.createHash("sha256").update(JSON.stringify(resto)).digest("hex") };
  fs.writeFileSync(r.diario, JSON.stringify(nuevo) + "\n");
  const a = JSON.stringify({ modo: "real", genesis: nuevo.hash, n: 0, hash: nuevo.hash }) + "\n";
  fs.writeFileSync(r.ancla, a); fs.writeFileSync(r.externa, a);
  comprobar(await lanza(() => e.cfg.libro.leer(), "LibroInvalido"), "Libro falsificado con presupuesto de US$ 500: rechazado al leer (B2)");
  cerrar(e);
}

// ── 3. Bloqueo ────────────────────────────────────────────────────────
{
  const e = entorno(); cerrar(e);
  comprobar(await lanza(() => e.cfg.libro.registrar("prueba", {}), "BloqueoOcupado"), "Escribir en el libro sin el bloqueo: rechazado (B4)");
  const vivo = { pid: process.ppid || 1, host: os.hostname(), desde: "prueba" };
  fs.writeFileSync(e.cfg.libro.rutas.bloqueo, JSON.stringify(vivo));
  comprobar(await lanza(() => e.cfg.libro.bloquear(), "BloqueoOcupado"), "Bloqueo de un proceso vivo: segunda ejecución rechazada");
  fs.writeFileSync(e.cfg.libro.rutas.bloqueo, JSON.stringify({ ...vivo, pid: 999999 }));
  e.cfg.libro.bloquear();
  comprobar(fs.readdirSync(path.dirname(e.cfg.libro.rutas.bloqueo)).some((f) => f.startsWith("bloqueo.recuperado-")), "Bloqueo de un proceso muerto: se recupera y se conserva como evidencia");
  cerrar(e);
}

// ── 4. Puerta de gasto real (A1, M3) ─────────────────────────────────
{
  process.env.PRUEBAS_ENTORNO_DE_PRUEBA = "0";
  comprobar(await lanza(() => configurar({ modo: "real", dir: path.join(TMP, "x"), dirAnclas: path.join(TMP, "y") }), "ErrorFatal"), "Fuera del entorno de pruebas, el modo real no acepta otra carpeta de libro");
  process.env.PRUEBAS_ENTORNO_DE_PRUEBA = "1";
  comprobar(await lanza(() => configurar({ modo: "real", dir: path.join(AQUI, "datos", "alterno"), dirAnclas: path.join(TMP, "y") }), "ErrorFatal"), "Carpeta alternativa fuera de la carpeta temporal: rechazada");
  const e = entorno();
  comprobar(await lanza(() => llamar(peticion()), "GastoNoAutorizado") && e.contador.peticiones === 0, "Script que importa el núcleo y llama sin autorizar: GastoNoAutorizado y 0 peticiones");
  comprobar(await lanza(() => autorizarGastoReal("AUTORIZO M1 HASTA US$ 12.60"), "GastoNoAutorizado"), "Frase sin el código de un solo uso: rechazada");
  const vieja = fraseEsperada();
  e.cfg.libro.registrar("nota", { texto: "un evento cualquiera" });
  comprobar(await lanza(() => autorizarGastoReal(vieja), "GastoNoAutorizado"), "Frase de una ejecución anterior (código vencido): rechazada (M3)");
  autorizarGastoReal(fraseEsperada());
  const r = await llamar(peticion());
  comprobar(r.ok && e.contador.peticiones === 1 && e.cfg.libro.leer().eventos >= 4, "Con la frase vigente: autorización registrada en el libro y llamada hecha");
  cerrar(e);
  const b = path.join(TMP, `e${++n}`);
  const c = configurar({ modo: "real", dir: path.join(b, "d"), dirAnclas: path.join(b, "a") }); // entorno de prueba sin red simulada
  c.libro.bloquear(); c.libro.iniciar({ etapa: "M1", presupuestoUSD: 1, gastoConsolaPrevioUSD: 0 }); autorizarGastoReal(fraseEsperada());
  comprobar(await lanza(() => llamar(peticion()), "ErrorFatal") && estadoGasto().comprometidoUSD === 0, "Entorno de pruebas: red real bloqueada antes de reservar (comprometido 0)");
  c.libro.liberar();
}

// ── 5. Llamadas, errores e inciertas (A2, B3) ────────────────────────
async function conEscenario(escenario, fn) { const e = entorno({ escenario }); autorizarGastoReal(fraseEsperada()); try { await fn(e); } finally { cerrar(e); } }
await conEscenario("http401", async (e) => {
  comprobar(await lanza(() => llamar(peticion()), "ErrorFatal") && e.contador.peticiones === 1 && estadoGasto().comprometidoUSD === 0 && estadoGasto().gastadoUSD === 0, "HTTP 401: se detiene sin reintentar y la reserva se anula (no facturado)");
});
await conEscenario("http400", async () => { comprobar(await lanza(() => llamar(peticion()), "ErrorFatal"), "HTTP 400: se detiene"); });
await conEscenario("transitorio", async (e) => {
  const r = await llamar(peticion());
  comprobar(r.ok && e.contador.peticiones === 2 && estadoGasto().comprometidoUSD === 0, "HTTP 529: un reintento con el mismo modelo; la reserva fallida se anula");
});
await conEscenario("red", async (e) => {
  const r = await llamar(peticion()); const g = estadoGasto();
  comprobar(r.ok && e.contador.peticiones === 2 && g.pendientes.length === 1 && g.comprometidoUSD > 0, "Corte de red: reintento, y la reserva en vuelo sigue contando como comprometida");
});
await conEscenario("red_persistente", async (e) => {
  comprobar(await lanza(() => llamar(peticion()), "LlamadaIncierta") && e.contador.peticiones === 3 && estadoGasto().pendientes.length === 3, "Red caída: 3 intentos, LlamadaIncierta y las 3 reservas quedan comprometidas");
  comprobar(await lanza(() => llamar(peticion()), "LlamadaIncierta") && e.contador.peticiones === 3, "Relanzar con una llamada incierta pendiente: se detiene sin enviar nada");
  const c2 = e.reconfigurar({ reintentarInciertas: true, fetchPrueba: (() => { const s = crearFetchSimulado({ escenario: "aprobar" }); return async (u, i) => { e.contador.peticiones++; return s(u, i); }; })() });
  autorizarGastoReal(fraseEsperada());
  const r = await llamar(peticion()); const g = estadoGasto();
  comprobar(r.ok && g.pendientes.length === 3 && g.gastadoUSD > 0, "--reintentar-inciertas: se repite la llamada y las reservas antiguas siguen comprometidas");
  e.cfg = c2;
});
await conEscenario("cuerpo_ilegible", async (e) => {
  let tipo = null;
  try { await llamar(peticion()); } catch (x) { tipo = x.name; }
  const g = estadoGasto();
  comprobar(tipo === "LlamadaIncierta" && g.pendientes.length === 1 && g.comprometidoUSD > 0 && !fs.readFileSync(e.cfg.libro.rutas.diario, "utf8").includes('"anulacion"'), "HTTP 200 con cuerpo ilegible: NO se anula, queda comprometido y se detiene sin TypeError (A2)");
});
await conEscenario("sobrecosto", async () => {
  comprobar(await lanza(() => llamar(peticion()), "SobrecostoDetectado") && estadoGasto().gastadoUSD > 0, "Costo real mayor que la reserva: se registra y se detiene todo (B3)");
});
await conEscenario("rechazo", async (e) => {
  const r = await llamar(peticion());
  comprobar(!r.ok && r.codigo === "RECHAZO" && e.contador.peticiones === 1, "Rechazo por seguridad: no se reintenta ni se cambia de modelo");
});
await conEscenario("max_tokens", async (e) => {
  const r = await llamar(peticion());
  comprobar(r.ok && e.contador.peticiones === 2, "max_tokens una vez: un reintento de formato y éxito");
});

// ── 6. Tope de gasto ─────────────────────────────────────────────────
{
  const e = entorno({ presupuesto: 0.05 }); autorizarGastoReal(fraseEsperada());
  const grande = peticion({ modelo: "opus", esfuerzo: "medium", maxTokens: 4000 });
  comprobar(peorCasoUSD(construirCuerpo({ ...grande, sistema: grande.sistema })) > 0.05 * 0.97 && await lanza(() => llamar(grande), "PresupuestoAgotado") && e.contador.peticiones === 0, "Reserva del peor caso mayor que el disponible: PresupuestoAgotado sin enviar nada");
  let i = 0, detenido = false;
  try { for (; i < 500; i++) await llamar(peticion({ modelo: "sonnet", maxTokens: 1500, mensaje: `CASO: L${i}\nGasto ${i}` })); } catch (x) { detenido = x.name === "PresupuestoAgotado"; }
  const g = estadoGasto();
  comprobar(detenido && g.totalUSD <= g.limiteUSD + 1e-9, `Muchas llamadas seguidas: se detiene antes del límite (total US$ ${g.totalUSD.toFixed(4)} ≤ US$ ${g.limiteUSD.toFixed(4)})`);
  cerrar(e);
}

// ── 7. Caché de respuestas (M1, M2, M4, 2b) ──────────────────────────
{
  const e = entorno(); autorizarGastoReal(fraseEsperada());
  const r1 = await llamar(peticion());
  const r2 = await llamar(peticion());
  comprobar(r2.ok && r2.registro.reutilizada && e.contador.peticiones === 1 && Math.abs(r2.registro.costoOriginalUSD - r1.registro.costoUSD) < 1e-6 && r2.registro.costoUSD === 0, "Respuesta pagada: se reutiliza sin llamar y conserva su costo original (M4)");
  await llamar(peticion({ modelo: "sonnet" })); await llamar(peticion({ esfuerzo: "medium" })); await llamar(peticion({ maxTokens: 401 }));
  comprobar(e.contador.peticiones === 4, "Cambiar modelo, esfuerzo o max_tokens nunca reutiliza una respuesta ajena");
  const dirResp = path.join(e.opciones.dir, "respuestas");
  const est0 = estadoGasto();
  const archivo = crypto.createHash("sha256").update(JSON.stringify({ modo: "real", etapa: est0.etapa, genesis: est0.genesis, cuerpo: construirCuerpo(peticion()) })).digest("hex") + ".json";
  const original = fs.readFileSync(path.join(dirResp, archivo), "utf8");
  fs.writeFileSync(path.join(dirResp, archivo), original.slice(0, 50));
  comprobar(await lanza(() => llamar(peticion()), "CacheInvalida"), "Respuesta guardada dañada: se detiene (no se trata como dato) (M2)");
  fs.writeFileSync(path.join(dirResp, archivo), original);
  cerrar(e);

  // Respuestas de otro libro (simulado u otra etapa) copiadas a la carpeta real
  const sim = entorno({ modo: "simulado" });
  await llamar(peticion());
  const real = entorno();
  autorizarGastoReal(fraseEsperada());
  const destino = path.join(real.opciones.dir, "respuestas"); fs.mkdirSync(destino, { recursive: true });
  for (const f of fs.readdirSync(path.join(sim.opciones.dir, "respuestas"))) {
    const x = JSON.parse(fs.readFileSync(path.join(sim.opciones.dir, "respuestas", f), "utf8"));
    const est = estadoGasto();
    // el atacante reescribe la entrada con la clave que usaría el libro real
    const cuerpo = construirCuerpo({ ...peticion() });
    const clave = crypto.createHash("sha256").update(JSON.stringify({ modo: "real", etapa: est.etapa, genesis: est.genesis, cuerpo })).digest("hex");
    fs.writeFileSync(path.join(destino, `${clave}.json`), JSON.stringify({ ...x, clave, modo: "real", genesis: est.genesis }));
  }
  comprobar(await lanza(() => llamar(peticion()), "CacheInvalida") && real.contador.peticiones === 0, "Respuestas simuladas copiadas a la carpeta real: rechazadas, no hay pago registrado en el libro real (M1)");
  cerrar(real); cerrar(sim);
}

// ── 8. Línea de comandos ─────────────────────────────────────────────
const cli = (script, args, env = {}) => spawnSync(process.execPath, [path.join(AQUI, script), ...args], { encoding: "utf8", env: { ...process.env, ...env } });
{
  comprobar(cli("ejecutar.mjs", []).status === 2, "ejecutar.mjs sin --modo: código 2");
  comprobar(cli("ejecutar.mjs", ["--modo=real"], { PRUEBAS_ENTORNO_DE_PRUEBA: "0", PRUEBAS_DIR_DATOS: path.join(TMP, "z"), PRUEBAS_DIR_ANCLAS: path.join(TMP, "za") }).status === 2, "ejecutar.mjs con carpeta alternativa fuera del entorno de pruebas: código 2");
  const b = path.join(TMP, `cli${++n}`);
  const env = { PRUEBAS_DIR_DATOS: path.join(b, "d"), PRUEBAS_DIR_ANCLAS: path.join(b, "a"), ANTHROPIC_API_KEY: "" };
  comprobar(cli("ejecutar.mjs", ["--modo=real"], env).status === 3, "Modo real sin libro iniciado: código 3");
  const c = configurar({ modo: "real", dir: env.PRUEBAS_DIR_DATOS, dirAnclas: env.PRUEBAS_DIR_ANCLAS });
  c.libro.bloquear(); c.libro.iniciar({ etapa: "M1", presupuestoUSD: 1, gastoConsolaPrevioUSD: 0 });
  const vieja = fraseEsperada(); c.libro.registrar("nota", {}); c.libro.liberar();
  comprobar(cli("ejecutar.mjs", ["--modo=real", "--casos=P6-excel-presupuesto"], env).status === 5, "Modo real sin acceso declarado: código 5");
  comprobar(cli("ejecutar.mjs", ["--modo=real", "--casos=P6-excel-presupuesto", "--acceso-por-proxy"], env).status === 5, "Modo real sin confirmación (sin terminal): código 5");
  comprobar(cli("ejecutar.mjs", ["--modo=real", "--casos=P6-excel-presupuesto", "--acceso-por-proxy"], { ...env, CONFIRMACION_GASTO_REAL: vieja }).status === 5, "Variable CONFIRMACION_GASTO_REAL con una frase vencida: código 5");
  const c2 = configurar({ modo: "real", dir: env.PRUEBAS_DIR_DATOS, dirAnclas: env.PRUEBAS_DIR_ANCLAS });
  const r = cli("ejecutar.mjs", ["--modo=real", "--casos=P6-excel-presupuesto", "--acceso-por-proxy"], { ...env, CONFIRMACION_GASTO_REAL: fraseEsperada() });
  comprobar(r.status === 8 && /Red real bloqueada/.test(r.stderr) && estadoGasto().comprometidoUSD === 0, "Frase vigente en el entorno de pruebas: la red real sigue bloqueada (código 8, nada comprometido)");
  fs.writeFileSync(c2.libro.rutas.bloqueo, JSON.stringify({ pid: process.pid, host: os.hostname(), desde: "prueba" }));
  comprobar(cli("ejecutar.mjs", ["--modo=real"], env).status === 4, "Ejecución concurrente (bloqueo de un proceso vivo): código 4");
  fs.rmSync(c2.libro.rutas.bloqueo);

  const s = path.join(TMP, `cli${++n}`);
  const envS = { PRUEBAS_DIR_DATOS: path.join(s, "d"), PRUEBAS_DIR_ANCLAS: path.join(s, "a") };
  const sim = cli("ejecutar.mjs", ["--modo=simulado", "--casos=P6-excel-presupuesto"], envS);
  comprobar(sim.status === 0 && fs.existsSync(path.join(envS.PRUEBAS_DIR_DATOS, "resultados", "P6-excel-presupuesto.json")), "Etapa simulada de punta a punta: resultado guardado");
  const dirResp = path.join(envS.PRUEBAS_DIR_DATOS, "respuestas");
  const resp = fs.readdirSync(dirResp).map((f) => path.join(dirResp, f)).find((f) => JSON.parse(fs.readFileSync(f, "utf8")).rol === "constructor");
  fs.writeFileSync(resp, "{dañado");
  fs.rmSync(path.join(envS.PRUEBAS_DIR_DATOS, "resultados", "P6-excel-presupuesto.json"));
  const dan = cli("ejecutar.mjs", ["--modo=simulado", "--casos=P6-excel-presupuesto"], envS);
  comprobar(dan.status === 3 && !fs.existsSync(path.join(envS.PRUEBAS_DIR_DATOS, "resultados", "P6-excel-presupuesto.json")), "Caché dañada durante una ruta: se detiene (código 3) y no se guarda un resultado degradado falso");
  const archivoRes = path.join(envS.PRUEBAS_DIR_DATOS, "resultados", "P99-ajeno.json");
  fs.writeFileSync(archivoRes, JSON.stringify({ modo: "real", etapa: "M1", caso: { id: "P99-ajeno" } }));
  comprobar(cli("informe.mjs", ["--modo=simulado"], envS).status === 10, "Informe con un resultado de otro modo: código 10");
  comprobar(cli("libro.mjs", ["reiniciar-simulado", "--modo=real"], { PRUEBAS_DIR_DATOS: "" }).status === 2, "reiniciar-simulado nunca acepta el modo real");
  comprobar(cli("libro.mjs", ["estado", "--modo=real"], envS).status === 2, "libro.mjs solo administra las carpetas canónicas");
}

console.log(`\n${ok}/${ok + fallos} comprobaciones correctas`);
process.exit(fallos ? 1 : 0);
