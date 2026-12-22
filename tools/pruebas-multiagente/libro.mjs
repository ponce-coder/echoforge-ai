// Libro de gasto del banco de pruebas: diario de eventos encadenado con hashes, anclas local y externa, y bloqueo exclusivo.
//
//   node libro.mjs estado             --modo=simulado|real
//   node libro.mjs iniciar            --modo=real --etapa=M1 --presupuesto=12.60 --gasto-consola-previo=0.00
//   node libro.mjs reparar            --modo=real      (solo elimina una última línea incompleta; guarda respaldo)
//   node libro.mjs resolver           --modo=real --id=<reserva> --costo=<US$>   (concilia una llamada incierta con la consola)
//   node libro.mjs liberar-bloqueo    --modo=...       (solo si el proceso dueño ya no existe)
//   node libro.mjs reiniciar-simulado --modo=simulado
//
// Principio: si algo no se puede validar, se DETIENE. Nunca asume gasto cero.
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const PRESUPUESTO_MAXIMO_AUTORIZADO = 12.6; // US$; autorización vigente. Ampliarlo exige una nueva autorización escrita.
export const MARGEN = 0.97; // se reserva un 3 % para imprecisiones de la estimación
export const MODOS = ["simulado", "real"];
const DIR_ANCLAS_PREDETERMINADO = path.join(os.homedir(), ".echoforge-pruebas");
const LIBERAR_AL_SALIR = new Set();
process.on("exit", () => { for (const f of LIBERAR_AL_SALIR) f(); });

export class LibroInvalido extends Error { name = "LibroInvalido"; }
export class PresupuestoAgotado extends Error { name = "PresupuestoAgotado"; }
export class BloqueoOcupado extends Error { name = "BloqueoOcupado"; }
export class SobrecostoDetectado extends Error { name = "SobrecostoDetectado"; }

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
const redondear = (x) => Math.round(x * 1e6) / 1e6;

/** Carpeta canónica de datos de un modo. El modo real solo admite esta. */
export const dirCanonico = (modo) => path.join(AQUI, "datos", modo);

function escribirAtomico(ruta, contenido) {
  const tmp = `${ruta}.tmp-${process.pid}`;
  const fd = fs.openSync(tmp, "w");
  fs.writeSync(fd, contenido); fs.fsyncSync(fd); fs.closeSync(fd);
  fs.renameSync(tmp, ruta);
}

function procesoVivo(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; }
}

export function abrirLibro({ modo, dir = dirCanonico(modo), dirAnclas = DIR_ANCLAS_PREDETERMINADO } = {}) {
  if (!MODOS.includes(modo)) throw new LibroInvalido(`Modo inválido: ${JSON.stringify(modo)}`);
  const real = modo === "real";
  const id = sha256(path.resolve(dir)).slice(0, 16);
  const rutas = {
    dir,
    diario: path.join(dir, "diario.jsonl"),
    ancla: path.join(dir, "ancla.json"),
    bloqueo: path.join(dir, "bloqueo"),
    externa: path.join(dirAnclas, `${modo}-${id}.json`),
  };
  let tengoBloqueo = false;

  // ── Lectura y validación ──────────────────────────────────────────
  function leer() {
    const hayD = fs.existsSync(rutas.diario), hayA = fs.existsSync(rutas.ancla), hayE = fs.existsSync(rutas.externa);
    if (!hayD) {
      if (hayA || hayE) throw new LibroInvalido(`Falta el diario (${rutas.diario}) pero existen anclas: el libro fue borrado. No se puede asumir gasto cero.`);
      throw new LibroInvalido(`No hay libro ${modo} iniciado (${rutas.diario}).${real ? " Inícialo con: node libro.mjs iniciar --modo=real ..." : ""}`);
    }
    const texto = fs.readFileSync(rutas.diario, "utf8");
    if (texto.length && !texto.endsWith("\n")) throw new LibroInvalido("El diario termina en una línea incompleta (corte a mitad de escritura). Revisa y ejecuta: node libro.mjs reparar");
    const eventos = [];
    let previo = "0".repeat(64);
    for (const [i, linea] of texto.split("\n").filter(Boolean).entries()) {
      let ev;
      try { ev = JSON.parse(linea); } catch { throw new LibroInvalido(`Línea ${i + 1} del diario no es JSON válido.`); }
      const { hash, ...resto } = ev;
      if (ev.n !== i || ev.previo !== previo || sha256(JSON.stringify(resto)) !== hash) throw new LibroInvalido(`La cadena del diario se rompe en el evento ${i}: el diario fue modificado.`);
      eventos.push(ev); previo = hash;
    }
    if (!eventos.length || eventos[0].tipo !== "inicio") throw new LibroInvalido("El diario no empieza con un evento de inicio.");
    const inicio = eventos[0].datos;
    if (inicio.modo !== modo) throw new LibroInvalido(`El libro es del modo ${inicio.modo}, no ${modo}.`);
    if (real && !(inicio.presupuestoUSD > 0 && inicio.presupuestoUSD <= PRESUPUESTO_MAXIMO_AUTORIZADO))
      throw new LibroInvalido(`Presupuesto real ${inicio.presupuestoUSD} fuera de lo autorizado (máximo US$ ${PRESUPUESTO_MAXIMO_AUTORIZADO}).`);

    // Anclas: deben coincidir con el último evento (o con el penúltimo si el corte fue justo antes de actualizarlas).
    const ultimo = eventos.at(-1), penultimo = eventos.at(-2);
    const validarAncla = (ruta, nombre) => {
      let a;
      try { a = JSON.parse(fs.readFileSync(ruta, "utf8")); } catch { throw new LibroInvalido(`El ancla ${nombre} (${ruta}) falta o está dañada.`); }
      if (a.genesis !== eventos[0].hash) throw new LibroInvalido(`El ancla ${nombre} pertenece a otro libro: el diario fue reemplazado.`);
      if (a.n === ultimo.n && a.hash === ultimo.hash) return false;
      if (penultimo && a.n === penultimo.n && a.hash === penultimo.hash) return true; // atrasada un evento: se actualiza
      if (a.n > ultimo.n) throw new LibroInvalido(`El ancla ${nombre} va por el evento ${a.n} y el diario solo tiene ${ultimo.n + 1}: se borraron eventos (recorte o copia anterior).`);
      throw new LibroInvalido(`El ancla ${nombre} no coincide con el diario: fue modificado.`);
    };
    const atrasadaLocal = validarAncla(rutas.ancla, "local");
    if (!inicio.anclaExterna) throw new LibroInvalido("El evento de inicio no registra el ancla externa.");
    if (path.resolve(inicio.anclaExterna) !== path.resolve(rutas.externa)) throw new LibroInvalido(`El libro registra su ancla externa en ${inicio.anclaExterna}, no en ${rutas.externa}.`);
    if (!hayE) throw new LibroInvalido(`Falta el ancla externa (${rutas.externa}). Sin ella no se puede descartar que el libro sea una copia anterior.`);
    const atrasadaExterna = validarAncla(rutas.externa, "externa");
    if (atrasadaLocal || atrasadaExterna) escribirAnclas(eventos);
    return resumir(eventos);
  }

  function resumir(eventos) {
    const inicio = eventos[0].datos;
    const reservas = new Map();
    let gastado = 0;
    const liquidaciones = new Map();
    for (const ev of eventos) {
      const d = ev.datos;
      if (ev.tipo === "reserva") reservas.set(d.id, { ...d, estado: "pendiente" });
      else if (ev.tipo === "liquidacion" || ev.tipo === "resolucion") {
        const r = reservas.get(d.id);
        if (!r || r.estado !== "pendiente") throw new LibroInvalido(`${ev.tipo} de una reserva inexistente o ya cerrada: ${d.id}`);
        r.estado = "liquidada"; r.costoUSD = d.costoUSD; gastado += d.costoUSD;
        liquidaciones.set(d.id, { costoUSD: d.costoUSD, clave: r.clave });
      } else if (ev.tipo === "anulacion") {
        const r = reservas.get(d.id);
        if (!r || r.estado !== "pendiente") throw new LibroInvalido(`Anulación de una reserva inexistente o ya cerrada: ${d.id}`);
        r.estado = "anulada";
      }
    }
    const pendientes = [...reservas.values()].filter((r) => r.estado === "pendiente");
    const comprometido = pendientes.reduce((n, r) => n + r.usd, 0);
    const limite = redondear(inicio.presupuestoUSD * MARGEN);
    return {
      modo, etapa: inicio.etapa, presupuestoUSD: inicio.presupuestoUSD, limiteUSD: limite,
      gastadoUSD: redondear(gastado), comprometidoUSD: redondear(comprometido), totalUSD: redondear(gastado + comprometido),
      pendientes, liquidaciones, genesis: eventos[0].hash, ultimoHash: eventos.at(-1).hash, eventos: eventos.length,
    };
  }

  // ── Escritura ─────────────────────────────────────────────────────
  function escribirAnclas(eventos) {
    const a = JSON.stringify({ modo, genesis: eventos[0].hash, n: eventos.at(-1).n, hash: eventos.at(-1).hash, diario: path.resolve(rutas.diario) }) + "\n";
    escribirAtomico(rutas.ancla, a);
    fs.mkdirSync(path.dirname(rutas.externa), { recursive: true });
    escribirAtomico(rutas.externa, a);
  }

  function agregar(tipo, datos) {
    if (!tengoBloqueo) throw new BloqueoOcupado("Escritura en el libro sin tener el bloqueo exclusivo.");
    const eventos = fs.readFileSync(rutas.diario, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const ev = { n: eventos.length, tipo, ts: new Date().toISOString(), datos, previo: eventos.at(-1).hash };
    ev.hash = sha256(JSON.stringify(ev));
    const fd = fs.openSync(rutas.diario, "a");
    fs.writeSync(fd, JSON.stringify(ev) + "\n"); fs.fsyncSync(fd); fs.closeSync(fd);
    eventos.push(ev);
    escribirAnclas(eventos);
    return ev;
  }

  function iniciar({ etapa, presupuestoUSD, gastoConsolaPrevioUSD = null }) {
    if (!(presupuestoUSD > 0 && presupuestoUSD <= PRESUPUESTO_MAXIMO_AUTORIZADO)) throw new LibroInvalido(`Presupuesto inválido: ${presupuestoUSD}. Máximo autorizado: US$ ${PRESUPUESTO_MAXIMO_AUTORIZADO}.`);
    if (!/^[A-Za-z0-9_-]{1,24}$/.test(etapa ?? "")) throw new LibroInvalido(`Etapa inválida: ${JSON.stringify(etapa)}`);
    if (fs.existsSync(rutas.diario) || fs.existsSync(rutas.ancla) || fs.existsSync(rutas.externa))
      throw new LibroInvalido("Ya existe un libro (o rastros de uno) para este modo. Un libro nunca se reinicia.");
    let presupuesto = presupuestoUSD;
    if (real) {
      if (typeof gastoConsolaPrevioUSD !== "number" || !Number.isFinite(gastoConsolaPrevioUSD) || gastoConsolaPrevioUSD < 0) throw new LibroInvalido("Falta --gasto-consola-previo=<US$>: el gasto que muestra la consola de Anthropic para esta clave antes de empezar.");
      presupuesto = redondear(presupuestoUSD - gastoConsolaPrevioUSD);
      if (presupuesto <= 0) throw new LibroInvalido("El gasto previo de la consola ya agota el presupuesto autorizado.");
    }
    fs.mkdirSync(rutas.dir, { recursive: true });
    const ev = { n: 0, tipo: "inicio", ts: new Date().toISOString(),
      datos: { modo, etapa, presupuestoUSD: presupuesto, presupuestoAutorizadoUSD: presupuestoUSD, gastoConsolaPrevioUSD, anclaExterna: path.resolve(rutas.externa), host: os.hostname() },
      previo: "0".repeat(64) };
    ev.hash = sha256(JSON.stringify(ev));
    const fd = fs.openSync(rutas.diario, "wx");
    fs.writeSync(fd, JSON.stringify(ev) + "\n"); fs.fsyncSync(fd); fs.closeSync(fd);
    escribirAnclas([ev]);
    return leer();
  }

  /** Reserva el peor caso. Falla si gastado + comprometido + reserva supera el límite operativo. */
  function reservar({ usd, clave, rol, modelo }) {
    const e = leer();
    if (!(usd > 0)) throw new LibroInvalido(`Reserva inválida: ${usd}`);
    if (e.totalUSD + usd > e.limiteUSD + 1e-9)
      throw new PresupuestoAgotado(`La llamada (${rol}, ${modelo}) podría costar hasta US$ ${usd.toFixed(4)}; gastado ${e.gastadoUSD.toFixed(4)} + comprometido ${e.comprometidoUSD.toFixed(4)} dejaría el total por encima del límite US$ ${e.limiteUSD.toFixed(2)}.`);
    const id = `r${e.eventos}-${crypto.randomBytes(3).toString("hex")}`;
    agregar("reserva", { id, usd: redondear(usd), clave, rol, modelo });
    return id;
  }

  /** Cierra una reserva con el costo real. Si supera la reserva, lo registra igual (es la verdad) y detiene la ejecución. */
  function liquidar(id, costoUSD, uso) {
    const e = leer();
    const r = e.pendientes.find((x) => x.id === id);
    if (!r) throw new LibroInvalido(`No hay reserva pendiente ${id}`);
    agregar("liquidacion", { id, costoUSD: redondear(costoUSD), uso });
    if (costoUSD > r.usd + 1e-9) throw new SobrecostoDetectado(`El costo real de ${id} (US$ ${costoUSD.toFixed(6)}) superó la reserva (US$ ${r.usd.toFixed(6)}). La estimación del peor caso falló: se detiene todo.`);
  }

  /** Solo para respuestas HTTP de error (≥ 400), que Anthropic no factura. */
  function anular(id, motivo) {
    const e = leer();
    if (!e.pendientes.some((x) => x.id === id)) throw new LibroInvalido(`No hay reserva pendiente ${id}`);
    agregar("anulacion", { id, motivo });
  }

  /** Concilia una reserva incierta con el costo visto en la consola de Anthropic. */
  function resolver(id, costoUSD, nota) {
    const e = leer();
    if (!e.pendientes.some((x) => x.id === id)) throw new LibroInvalido(`No hay reserva pendiente ${id}`);
    if (typeof costoUSD !== "number" || !Number.isFinite(costoUSD) || costoUSD < 0) throw new LibroInvalido(`Costo inválido: ${costoUSD}`);
    agregar("resolucion", { id, costoUSD: redondear(costoUSD), nota });
  }

  function registrar(tipo, datos) { leer(); return agregar(tipo, datos); }

  // ── Bloqueo exclusivo ─────────────────────────────────────────────
  function bloquear() {
    fs.mkdirSync(rutas.dir, { recursive: true });
    const datos = JSON.stringify({ pid: process.pid, host: os.hostname(), desde: new Date().toISOString() });
    for (let intento = 0; intento < 2; intento++) {
      try {
        const fd = fs.openSync(rutas.bloqueo, "wx"); fs.writeSync(fd, datos); fs.closeSync(fd);
        tengoBloqueo = true;
        LIBERAR_AL_SALIR.add(liberar);
        return;
      } catch (e) {
        if (e.code !== "EEXIST") throw e;
        let dueño = null;
        try { dueño = JSON.parse(fs.readFileSync(rutas.bloqueo, "utf8")); } catch {}
        if (dueño && dueño.host === os.hostname() && !procesoVivo(dueño.pid)) {
          fs.renameSync(rutas.bloqueo, `${rutas.bloqueo}.recuperado-${Date.now()}`); // se conserva como evidencia
          continue;
        }
        throw new BloqueoOcupado(`Otra ejecución del modo ${modo} tiene el bloqueo (${dueño ? `pid ${dueño.pid} en ${dueño.host} desde ${dueño.desde}` : "contenido ilegible"}).`);
      }
    }
    throw new BloqueoOcupado("No se pudo tomar el bloqueo.");
  }

  function liberar() {
    if (!tengoBloqueo) return;
    try {
      const d = JSON.parse(fs.readFileSync(rutas.bloqueo, "utf8"));
      if (d.pid === process.pid && d.host === os.hostname()) fs.unlinkSync(rutas.bloqueo);
    } catch {}
    tengoBloqueo = false;
    LIBERAR_AL_SALIR.delete(liberar);
  }

  /** Elimina solo una última línea incompleta (corte a mitad de escritura) y deja un respaldo. */
  function reparar() {
    const texto = fs.readFileSync(rutas.diario, "utf8");
    if (texto.endsWith("\n")) { leer(); return "El diario no tiene una línea incompleta; no hay nada que reparar."; }
    const corte = texto.lastIndexOf("\n") + 1;
    const respaldo = `${rutas.diario}.respaldo-${Date.now()}`;
    fs.copyFileSync(rutas.diario, respaldo);
    fs.truncateSync(rutas.diario, corte);
    try { leer(); } catch (e) { fs.copyFileSync(respaldo, rutas.diario); throw new LibroInvalido(`La reparación no deja un libro válido (${e.message}); se restauró el original.`); }
    return `Se eliminó la línea incompleta (${texto.length - corte} bytes). Respaldo: ${respaldo}`;
  }

  return { modo, rutas, leer, iniciar, reservar, liquidar, anular, resolver, registrar, bloquear, liberar, reparar };
}

/** ¿El historial de git ya contiene un libro real? Impide reiniciar el presupuesto borrando datos/real. */
function libroRealEnGit() {
  const rel = path.relative(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: AQUI, encoding: "utf8" }).trim(), path.join(dirCanonico("real"), "diario.jsonl"));
  const salida = execFileSync("git", ["log", "--all", "--format=%H", "--", rel], { cwd: AQUI, encoding: "utf8" }).trim();
  return salida ? salida.split("\n")[0] : null;
}

// ── CLI ───────────────────────────────────────────────────────────
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [orden, ...resto] = process.argv.slice(2);
  const a = Object.fromEntries(resto.map((x) => x.replace(/^--/, "").split("=")).map(([k, ...v]) => [k, v.join("=") || true]));
  const fallar = (codigo, m) => { console.error(`✖ ${m}`); process.exit(codigo); };
  if (!MODOS.includes(a.modo)) fallar(2, "Falta --modo=simulado o --modo=real.");
  if (process.env.PRUEBAS_DIR_DATOS) fallar(2, "libro.mjs solo administra las carpetas canónicas (datos/<modo>).");
  const libro = abrirLibro({ modo: a.modo });
  const mostrar = (e) => {
    console.log(`Libro ${e.modo} · etapa ${e.etapa}`);
    console.log(`Presupuesto US$ ${e.presupuestoUSD.toFixed(2)} (límite operativo US$ ${e.limiteUSD.toFixed(2)})`);
    console.log(`Gastado US$ ${e.gastadoUSD.toFixed(4)} · comprometido US$ ${e.comprometidoUSD.toFixed(4)} · disponible US$ ${(e.limiteUSD - e.totalUSD).toFixed(4)}`);
    for (const r of e.pendientes) console.log(`  pendiente ${r.id}: US$ ${r.usd.toFixed(4)} (${r.rol}, ${r.modelo})`);
  };
  try {
    if (orden === "estado") mostrar(libro.leer());
    else if (orden === "iniciar") {
      if (a.modo === "real") {
        const previo = libroRealEnGit();
        if (previo) fallar(3, `El historial de git ya contiene un libro real (commit ${previo.slice(0, 10)}). Restáuralo con git en lugar de iniciar otro: un libro real nunca se reinicia.`);
      }
      libro.bloquear();
      mostrar(libro.iniciar({ etapa: a.etapa, presupuestoUSD: Number(a.presupuesto), gastoConsolaPrevioUSD: a["gasto-consola-previo"] === undefined ? null : Number(a["gasto-consola-previo"]) }));
      if (a.modo === "real") console.log("\n⚠️  Haz commit y push de datos/real/ después de cada etapa. Configura además un límite de gasto en la consola de Anthropic.");
    } else if (orden === "reparar") { libro.bloquear(); console.log(libro.reparar()); }
    else if (orden === "resolver") { libro.bloquear(); libro.resolver(a.id, Number(a.costo), a.nota ?? "conciliado con la consola de Anthropic"); mostrar(libro.leer()); }
    else if (orden === "liberar-bloqueo") {
      if (!fs.existsSync(libro.rutas.bloqueo)) console.log("No hay bloqueo.");
      else { libro.bloquear(); libro.liberar(); console.log("Bloqueo recuperado y liberado."); }
    } else if (orden === "reiniciar-simulado") {
      if (a.modo !== "simulado") fallar(2, "Solo el libro simulado se puede reiniciar.");
      libro.bloquear();
      for (const f of ["diario", "ancla", "externa"]) fs.rmSync(libro.rutas[f], { force: true });
      for (const d of ["respuestas", "resultados"]) fs.rmSync(path.join(libro.rutas.dir, d), { recursive: true, force: true });
      console.log("Libro simulado reiniciado.");
    } else fallar(2, `Orden desconocida: ${orden ?? "(ninguna)"}. Usa estado | iniciar | reparar | resolver | liberar-bloqueo | reiniciar-simulado.`);
  } catch (e) {
    fallar(e.name === "BloqueoOcupado" ? 4 : 3, e.message);
  }
}
