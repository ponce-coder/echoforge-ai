// Comprobaciones de los caminos de los agentes con la API simulada (costo 0, sin red).
//   node probar-simulacion.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.PRUEBAS_ENTORNO_DE_PRUEBA = "1";
const { configurar, separarBloque, unirBloque, verificarMarcas, total, MODELOS } = await import("./nucleo.mjs");
const { ejecutarRuta, evaluar, RUTAS } = await import("./rutas.mjs");
const { CASOS } = await import("./casos.mjs");

const TMP = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "pruebas-simulacion-"));
process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
let ok = 0, fallos = 0, n = 0;
const comprobar = (c, d) => { if (c) { ok++; console.log(`✔ ${d}`); } else { fallos++; console.log(`✖ ${d}`); } };

function preparar(escenario, rol = "") {
  process.env.SIM_ESCENARIO = escenario; process.env.SIM_ROL = rol;
  const b = path.join(TMP, `s${++n}`);
  const cfg = configurar({ modo: "simulado", dir: path.join(b, "d"), dirAnclas: path.join(b, "a") });
  cfg.libro.bloquear(); cfg.libro.iniciar({ etapa: "simulacion", presupuestoUSD: 12.6 });
  return cfg;
}
const caso = (id) => { const c = CASOS.find((x) => x.id === id); const { cuerpo, bloque } = separarBloque(c.promptBase); return { ...c, promptBaseSinBloque: cuerpo, bloque }; };
const modelos = (r) => r.pasos.map((p) => `${p.paso}:${p.modelo}`).join(" ");

// Bloques protegidos
for (const c of CASOS) { const { cuerpo, bloque } = separarBloque(c.promptBase); if (unirBloque(cuerpo, bloque) !== c.promptBase) comprobar(false, `Bloques de ${c.id} no se recomponen`); }
comprobar(true, "Separar y unir los bloques protegidos devuelve el prompt base exacto en los 10 casos");
comprobar(separarBloque(CASOS.find((c) => c.id === "P7-texto-academico").promptBase).bloque.some((b) => b.texto.startsWith("INSTRUCCIONES DE HUMANIZACIÓN")), "P7: las instrucciones de humanización quedan protegidas");
comprobar(separarBloque(CASOS.find((c) => c.id === "P8-imagen-retrato").promptBase).bloque.some((b) => b.texto.startsWith("[FACE PRESERVATION")), "P8: la protección facial queda protegida");
let lanzo = false; try { verificarMarcas("sin marcas", [{ marca: "{{BLOQUE_PROTEGIDO_1}}" }]); } catch { lanzo = true; }
comprobar(lanzo, "Una salida que pierde un marcador protegido se rechaza");

// Rutas
{
  let cfg = preparar("aprobar");
  let r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
  comprobar(r.estado === "aprobado" && r.pasos.length === 2 && modelos(r) === "constructor:haiku critico:haiku", "Baja + aprobación: constructor y crítico Haiku, 2 pasos");
  r = await ejecutarRuta("escalonada", caso("P7-texto-academico"));
  comprobar(r.entregado.prompt.includes("INSTRUCCIONES DE HUMANIZACIÓN") && !r.entregado.prompt.includes("{{BLOQUE_PROTEGIDO"), "El prompt entregado restituye el bloque protegido literal");
  cfg.libro.liberar();

  cfg = preparar("objeciones");
  r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
  comprobar(r.estado === "corregido" && modelos(r) === "constructor:haiku critico:haiku corrector:sonnet verificadorR2:haiku", "Baja + objeción bloqueante: la ronda 2 escala el constructor a Sonnet");
  r = await ejecutarRuta("escalonada", caso("P5-general-foda"));
  comprobar(modelos(r) === "constructor:haiku critico:sonnet corrector:sonnet verificadorR2:sonnet", "Media: crítico Sonnet");
  r = await ejecutarRuta("escalonada", caso("P1-codigo-backend"));
  comprobar(modelos(r) === "constructor:sonnet critico:opus corrector:opus verificadorR2:opus", "Alta: constructor Sonnet, crítico Opus, corrector Opus");
  r = await ejecutarRuta("referencia", caso("P6-excel-presupuesto"));
  comprobar(r.pasos.every((p) => p.modelo === "opus" && p.esfuerzo === "medium"), "Referencia: todo Opus 5.5 con esfuerzo medio");
  r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"), { ...RUTAS.escalonada.baja, critico: ["sonnet", "low"] });
  comprobar(r.pasos.find((p) => p.paso === "critico").modelo === "sonnet", "Sustitución de un rol (crítico → Sonnet)");
  const c = caso("P6-excel-presupuesto");
  const vers = [{ var: "base", prompt: c.promptBase, etiqueta: "X" }, { var: "escalonada", prompt: "e", etiqueta: "Y" }, { var: "referencia", prompt: "r", etiqueta: "Z" }];
  const j = await evaluar(c, vers, "opus", "medium");
  comprobar(j.ok && j.salida.evaluaciones.every((e) => total(e) >= 5 && total(e) <= 50) && [...j.salida.ranking].sort().join("") === "XYZ", "Juez: evalúa X, Y y Z una vez cada una y devuelve un ranking completo");
  cfg.libro.liberar();

  cfg = preparar("escalar");
  r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
  comprobar(r.estado === "degradado" && r.entregado.prompt === CASOS.find((x) => x.id === "P6-excel-presupuesto").promptBase && !r.errorTecnico, "Objeción sin resolver tras la ronda 2: se entrega el prompt base (degradado), no un prompt dudoso");
  cfg.libro.liberar();

  cfg = preparar("rechazo", "critico");
  r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
  comprobar(r.estado === "degradado" && /RECHAZO/.test(r.motivo) && !r.errorTecnico && r.pasos.at(-1).intentos === 1, "Rechazo por seguridad: degradado al prompt base, sin reintentos ni cambio de modelo");
  cfg.libro.liberar();

  for (const [esc, desc] of [["json_invalido", "JSON inválido una vez"], ["max_tokens", "max_tokens una vez"], ["transitorio", "error 529 una vez"], ["red", "corte de red una vez"]]) {
    cfg = preparar(esc, "constructor");
    r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
    comprobar(!r.errorTecnico && r.estado === "corregido", `${desc}: se recupera con un reintento`);
    cfg.libro.liberar();
  }
  for (const [esc, desc] of [["json_invalido_persistente", "JSON inválido persistente"], ["max_tokens_persistente", "max_tokens persistente"]]) {
    cfg = preparar(esc, "critico");
    r = await ejecutarRuta("escalonada", caso("P6-excel-presupuesto"));
    comprobar(r.errorTecnico && r.estado === "fallo-tecnico", `${desc}: fallo técnico (no se guarda como dato de calidad)`);
    cfg.libro.liberar();
  }
}

// Peticiones bien formadas
{
  const { construirCuerpo, verificarCuerpo } = await import("./nucleo.mjs");
  const base = { esfuerzo: "low", maxTokens: 100, sistema: "s", mensaje: "m", esquema: { type: "object" } };
  const h = construirCuerpo({ ...base, modelo: "haiku" }), s = construirCuerpo({ ...base, modelo: "sonnet" }), o = construirCuerpo({ ...base, modelo: "opus", esfuerzo: "medium" });
  comprobar(h.model === MODELOS.haiku.id && h.thinking.type === "disabled", "Haiku 5.5: razonamiento desactivado");
  comprobar(s.model === MODELOS.sonnet.id && s.thinking.type === "between_tools", "Sonnet 5.5: razonamiento con between_tools");
  comprobar(o.model === MODELOS.opus.id && !("thinking" in o) && o.output_config.effort === "medium", "Opus 5.5: sin configurar el razonamiento, esfuerzo explícito");
  let mal = 0;
  for (const c of [{ ...o, thinking: { type: "disabled" } }, { ...h, temperature: 0.5 }, { ...h, model: "claude-opus-5-6" }, { ...h, max_tokens: 64000 }]) { try { verificarCuerpo(c); } catch { mal++; } }
  comprobar(mal === 4, "Peticiones que la API rechazaría (razonamiento en Opus, temperature, otro modelo, max_tokens excesivo): bloqueadas antes de gastar");
}

console.log(`\n${ok}/${ok + fallos} comprobaciones correctas`);
process.exit(fallos ? 1 : 0);
