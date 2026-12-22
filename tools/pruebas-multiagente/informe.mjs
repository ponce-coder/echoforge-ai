// Generador de informes: informe.md, revision-ciega.md (para la persona revisora) y, aparte, clave-revision.json.
//
//   node informe.mjs --modo=simulado|real [--sustitucion=critico-sonnet]
//
// Se niega a mezclar modos o etapas (código 10). Completa la ficha ciega ANTES de abrir la clave.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { configurar, estadoGasto } from "./nucleo.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((x) => x.replace(/^--/, "").split("=")).map(([k, ...v]) => [k, v.join("=") || true]));
const salir = (c, m) => { console.error(m); process.exit(c); };
if (args.modo !== "simulado" && args.modo !== "real") salir(2, "✖ Falta --modo=simulado o --modo=real.");
let cfg, estado;
try {
  cfg = configurar({ modo: args.modo, ...(process.env.PRUEBAS_DIR_DATOS ? { dir: process.env.PRUEBAS_DIR_DATOS, dirAnclas: process.env.PRUEBAS_DIR_ANCLAS } : {}) });
  estado = estadoGasto();
} catch (e) { salir(3, `✖ ${e.message}`); }

const DIR = typeof args.sustitucion === "string" ? path.join(cfg.resultados, `sustitucion-${args.sustitucion}`) : cfg.resultados;
if (!fs.existsSync(DIR)) salir(2, `✖ No hay resultados en ${DIR}`);
const res = fs.readdirSync(DIR).filter((f) => /^P\d+-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")))
  .sort((a, b) => parseInt(a.caso.id.slice(1)) - parseInt(b.caso.id.slice(1)));
if (!res.length) salir(2, `✖ No hay resultados en ${DIR}`);
const ajenos = res.filter((r) => r.modo !== args.modo || r.etapa !== estado.etapa);
if (ajenos.length) salir(10, `✖ Resultados de otro modo o etapa en ${DIR}: ${ajenos.map((r) => `${r.caso.id} (${r.modo}/${r.etapa})`).join(", ")}. No se genera el informe.`);

const usd = (x) => `US$ ${x.toFixed(4)}`;
const costo = (ruta) => ruta.pasos.reduce((n, p) => n + p.costoOriginalUSD, 0);
const reutilizadas = (ruta) => ruta.pasos.filter((p) => p.reutilizada).length;
const prom = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
const nota = (r, v) => prom([r.juezOpus.puntuaciones?.[v], r.juezSonnet.puntuaciones?.[v]].filter((x) => typeof x === "number"));

// ── Criterios (documento 14.5) ──
const mediaEsc = prom(res.map((r) => nota(r, "escalonada")).filter((x) => !isNaN(x)));
const mediaRef = prom(res.map((r) => nota(r, "referencia")).filter((x) => !isNaN(x)));
const bajoBase = res.filter((r) => nota(r, "escalonada") < nota(r, "base"));
const sinResolver = res.filter((r) => r.escalonada.estado === "degradado" && /sin resolver/.test(r.escalonada.motivo ?? ""));
const costoEsc = prom(res.map((r) => costo(r.escalonada)));
const costoRef = prom(res.filter((r) => !r.referenciaReutilizada).map((r) => costo(r.referencia)));
const prefiere = (juez, v) => res.filter((r) => r[juez].ranking?.[0] === v).length;

const L = [];
L.push(`# Informe de la etapa comparativa · modo ${args.modo.toUpperCase()} · etapa ${estado.etapa}${args.sustitucion ? ` · sustitución ${args.sustitucion}` : ""}`, "");
if (args.modo === "simulado") L.push("> ⚠️ **Datos simulados.** Las cifras de este informe no miden calidad ni costo reales: solo verifican que el banco funciona.", "");
L.push("## Gasto", "",
  `- Presupuesto ${usd(estado.presupuestoUSD)} · límite operativo ${usd(estado.limiteUSD)}`,
  `- Gastado ${usd(estado.gastadoUSD)} · comprometido (reservas sin cerrar) ${usd(estado.comprometidoUSD)}`,
  `- Costo medio por caso: escalonada ${usd(costoEsc)} · referencia ${isNaN(costoRef) ? "reutilizada" : usd(costoRef)}${!isNaN(costoRef) && costoRef > 0 ? ` (la escalonada cuesta el ${(100 * costoEsc / costoRef).toFixed(0)} %)` : ""}`,
  "- Los pasos reutilizados de la caché figuran con su costo original (ya pagado en una ejecución anterior).", "");
L.push("## Criterios de aceptación", "",
  `| Criterio | Resultado | ¿Cumple? |`, `|---|---|---|`,
  `| 1. Media escalonada ≥ 95 % de la referencia | ${mediaEsc.toFixed(1)} vs ${mediaRef.toFixed(1)} (${(100 * mediaEsc / mediaRef).toFixed(1)} %) | ${mediaEsc >= 0.95 * mediaRef ? "✅" : "❌"} |`,
  `| 2. Ningún caso de la escalonada por debajo del prompt base | ${bajoBase.length ? bajoBase.map((r) => r.caso.id).join(", ") : "ninguno"} | ${bajoBase.length ? "❌" : "✅"} |`,
  `| 3. Ninguna objeción bloqueante sin resolver | ${sinResolver.length ? sinResolver.map((r) => r.caso.id).join(", ") : "ninguna"} | ${sinResolver.length ? "❌" : "✅"} |`,
  `| 4. Tu preferencia no peor que la referencia en ≥ 6 de 8 casos | completa revision-ciega.md y compárala con clave-revision.json | pendiente |`, "");
L.push("## Sesgo de los jueces", "",
  `- Juez Opus: primer lugar para referencia (Opus) en ${prefiere("juezOpus", "referencia")} casos, escalonada en ${prefiere("juezOpus", "escalonada")}, base en ${prefiere("juezOpus", "base")}.`,
  `- Juez Sonnet: primer lugar para referencia en ${prefiere("juezSonnet", "referencia")} casos, escalonada en ${prefiere("juezSonnet", "escalonada")}, base en ${prefiere("juezSonnet", "base")}.`,
  "- Si el juez Opus favorece a la referencia mucho más que el juez Sonnet, puede estar prefiriendo a su propio modelo.", "");
L.push("## Casos", "", "| Caso | Dificultad | Escalonada | Referencia | Costo esc. | Costo ref. | Opus b/e/r | Sonnet b/e/r |", "|---|---|---|---|---|---|---|---|");
for (const r of res) {
  const p = (j) => j.puntuaciones ? `${j.puntuaciones.base}/${j.puntuaciones.escalonada}/${j.puntuaciones.referencia}` : j.detalle;
  const re = reutilizadas(r.escalonada), rr = reutilizadas(r.referencia);
  L.push(`| ${r.caso.id} | ${r.caso.dificultad} | ${r.escalonada.estado} | ${r.referencia.estado} | ${usd(costo(r.escalonada))}${re ? ` (${re} reutilizados)` : ""} | ${r.referenciaReutilizada ? "reutilizada" : usd(costo(r.referencia))}${rr ? ` (${rr} reutilizados)` : ""} | ${p(r.juezOpus)} | ${p(r.juezSonnet)} |`);
}
L.push("", "Puntuaciones: suma de 5 criterios de 1 a 10 (máximo 50). b = prompt base, e = escalonada, r = referencia.");
fs.writeFileSync(path.join(DIR, "informe.md"), L.join("\n") + "\n");

// ── Revisión ciega humana (orden propio, distinto del de los jueces) ──
const azar = (s) => { let x = parseInt(crypto.createHash("sha256").update(s).digest("hex").slice(0, 8), 16); return () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648); };
const ficha = ["# Revisión ciega", "", "Para cada caso, lee las tres versiones y marca cuál usarías. **No abras `clave-revision.json` hasta terminar.**", ""];
const clave = {};
for (const r of res) {
  const a = azar(`${r.caso.id}|humano`);
  const vers = [["base", r.promptBase], ["escalonada", r.escalonada.entregado.prompt], ["referencia", r.referencia.entregado.prompt]]
    .map(([v, p]) => ({ v, p, k: a() })).sort((x, y) => x.k - y.k);
  clave[r.caso.id] = Object.fromEntries(vers.map((x, i) => ["ABC"[i], x.v]));
  ficha.push(`## ${r.caso.id} · ${r.caso.cat} → ${r.caso.ia}`, "", "**Lo que pidió el usuario:**", ...Object.values(r.caso.campos).filter(Boolean).map((v) => `- ${v}`), "");
  vers.forEach((x, i) => ficha.push(`### Versión ${"ABC"[i]}`, "", "```text", x.p, "```", ""));
  ficha.push("Mi preferencia: [ ] A  [ ] B  [ ] C", "", "---", "");
}
fs.writeFileSync(path.join(DIR, "revision-ciega.md"), ficha.join("\n"));
fs.writeFileSync(path.join(DIR, "clave-revision.json"), JSON.stringify(clave, null, 1) + "\n");
console.log(`✔ Informe en ${path.join(DIR, "informe.md")}\n✔ Ficha ciega en ${path.join(DIR, "revision-ciega.md")} (clave aparte en clave-revision.json)`);
