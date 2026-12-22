// Genera casos.json con los prompts base de los 10 casos, usando el generador REAL de la app (/generador).
// Requiere la app en marcha y Playwright con Chromium:
//   npm run build && npx next start -p 3100   (en otra terminal)
//   node tools/pruebas-multiagente/generar-casos.mjs http://localhost:3100
//   (Playwright se busca con require: si está instalado globalmente, define NODE_PATH="$(npm root -g)")
// No llama a ninguna API de modelos.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const cargar = createRequire(import.meta.url);
const { chromium } = cargar("playwright");
const AQUI = path.dirname(fileURLToPath(import.meta.url));

const BASE = process.argv[2] || "http://localhost:3100";
// campos: [selector, valor] — "#id" se llena (input/textarea/select); "click:#id" hace clic; "check:#id" marca la casilla
const CASOS = [
  { id: "P1-codigo-backend", cat: "codigo", ia: "GitHub Copilot", dificultad: "alta", foco: "programación", campos: [["#cod-tipo", "backend"], ["#cod-tarea", "API REST en FastAPI para un sistema de reservas de laboratorio: autenticación con JWT, roles alumno/profesor, CRUD de reservas con validación de horarios traslapados y base de datos PostgreSQL con SQLAlchemy."], ["#cod-lang", "Python"]] },
  { id: "P2-codigo-script", cat: "codigo", ia: "ChatGPT", dificultad: "media", foco: "programación", campos: [["#cod-tipo", "script"], ["#cod-tarea", "Script que lea un CSV de calificaciones (matrícula, nombre, 4 parciales), calcule promedio ponderado (20/20/20/40), marque reprobados con promedio menor a 7 y exporte un Excel con formato condicional."]] },
  { id: "P3-documento-tesis", cat: "documento", ia: "Claude", dificultad: "alta", foco: "académico", campos: [["#doc-tipo", "tesis"], ["click:#tesis-nivel-mae", ""], ["#doc-tarea", "Marco teórico de una tesis de maestría sobre la adopción de inteligencia artificial generativa en la docencia universitaria en México, con citas en formato APA 7."]] },
  { id: "P4-documento-reporte", cat: "documento", ia: "Gemini", dificultad: "media", foco: "académico", campos: [["#doc-tipo", "reporte"], ["#doc-tarea", "Reporte sobre los Incoterms 2020 para la materia de Comercio Internacional: definición, clasificación por grupos, responsabilidades de comprador y vendedor, y un caso práctico de importación a México. Formato APA."]] },
  { id: "P5-general-foda", cat: "general", ia: "Perplexity", dificultad: "media", foco: "análisis", campos: [["#gen-categoria-tarea", "foda"], ["#gen-tarea", "Análisis FODA de una cafetería de especialidad que quiere abrir una segunda sucursal cerca de una universidad en Guadalajara."]] },
  { id: "P6-excel-presupuesto", cat: "excel", ia: "Copilot", dificultad: "baja", foco: "análisis", campos: [["#exc-tipo", "presupuesto"], ["#exc-tarea", "Presupuesto mensual de un estudiante foráneo: renta, comida, transporte, materiales y ahorro, con gráfica de gastos y alerta si se pasa del ingreso."]] },
  { id: "P7-texto-academico", cat: "texto", ia: "ChatGPT", dificultad: "alta", foco: "académico / complejo", campos: [["#txt-tono", "formal"], ["#txt-tarea", "Ensayo argumentativo de 1200 palabras sobre si las universidades deben permitir el uso de IA generativa en tareas, con postura clara, dos contraargumentos y conclusión."], ["check:#txt-humanizar", ""], ["#txt-humanizar-select", "mucho"]] },
  { id: "P8-imagen-retrato", cat: "imagen", ia: "Midjourney", dificultad: "media", foco: "creativo", campos: [["#img-tipo", "retrato"], ["#img-escena", "Retrato de graduación de una persona real con toga y birrete, en el campus al atardecer, sonriendo."], ["click:#opt-con-persona", ""]] },
  { id: "P9-video", cat: "video", ia: "Kling AI", dificultad: "media", foco: "creativo", campos: [["#vid-desc", "Clip de 8 segundos de un laboratorio de química: una estudiante mezcla dos reactivos y la solución cambia de azul a dorado, con vapor ligero."], ["click:#vid-opt-sin", ""]] },
  { id: "P10-canva-post", cat: "canva", ia: "Canva AI", dificultad: "baja", foco: "creativo", campos: [["#can-tipo", "post"], ["#can-tarea", "Post de Instagram para anunciar un taller gratuito de redacción académica el jueves a las 5 pm en la biblioteca central."]] },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("dialog", (d) => { console.error("Aviso del generador:", d.message()); d.dismiss(); });
  const salida = [];
  for (const c of CASOS) {
    await page.goto(`${BASE}/generador?cat=${c.cat}`);
    await page.waitForFunction(() => window.EF && document.querySelector(".pc .cat-chip.selected"));
    await page.locator(".pc .ia-chip", { hasText: c.ia }).first().click();
    const valores = {};
    for (const [sel, valor] of c.campos) {
      if (sel.startsWith("click:")) await page.click(sel.slice(6));
      else if (sel.startsWith("check:")) await page.$eval(sel.slice(6), (e) => { e.checked = true; e.dispatchEvent(new Event("change", { bubbles: true })); });
      else await page.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, valor);
      valores[sel] = valor;
    }
    await page.click("#btn-gen");
    await page.waitForFunction(() => document.getElementById("prompt-output").textContent.length > 0, null, { timeout: 5000 });
    const promptBase = await page.textContent("#prompt-output");
    salida.push({ id: c.id, cat: c.cat, ia: c.ia, dificultad: c.dificultad, foco: c.foco, camposUsuario: valores, promptBase });
    console.log(`✔ ${c.id}: ${promptBase.length} caracteres`);
  }
  await browser.close();
  fs.writeFileSync(path.join(AQUI, "casos.json"), JSON.stringify(salida, null, 1) + "\n");
})().catch((e) => { console.error(e); process.exit(1); });
