// Convierte referencia/promptcraft-2.html en los módulos del generador.
// Uso (desde la raíz): node scripts/convertir-promptcraft.mjs referencia/promptcraft-2.html src/components/generador
import fs from "node:fs";
const [,, origen, destino] = process.argv;
const L = fs.readFileSync(origen, "utf8").replace(/\r\n/g, "\n").split("\n");
const lineas = (a, b) => L.slice(a - 1, b).join("\n"); // inclusivo, 1-based
const idx = (re, desde = 1) => { for (let i = desde - 1; i < L.length; i++) if (re.test(L[i])) return i + 1; throw new Error("no encontrado " + re); };

// ---------- CSS ----------
const iniCss = idx(/^<style>/) + 1, finCss = idx(/^<\/style>/) - 1;
let css = lineas(iniCss, finCss).replace(/@import url\([^)]*\)[^;]*;\n?/g, "");
const fuentes = (s) => s.replace(/'Syne'/g, "'Space Grotesk'").replace(/'DM Sans'/g, "'Inter'").replace(/'DM Mono'/g, "'JetBrains Mono'");
css = fuentes(css).replace(/--bg:\s*#0d0d1f;/, "--bg:         #080812;").replace(/--card:\s*#0d0d1f;/, "--card:       #111126;");
// renombrar keyframes para no chocar con globals.css
const anims = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
const renombrar = (s) => anims.reduce((t, a) => t.replace(new RegExp(`(@keyframes\\s+|animation(?:-name)?\\s*:[^;}"]*?)\\b${a}\\b`, "g"), `$1pc-${a}`), s);
css = renombrar(css);
// quitar comentarios y prefijar selectores con .pc
css = css.replace(/\/\*[\s\S]*?\*\//g, "");
function prefijar(bloque) {
  let out = "", i = 0;
  while (i < bloque.length) {
    const ab = bloque.indexOf("{", i);
    if (ab < 0) { out += bloque.slice(i); break; }
    const sel = bloque.slice(i, ab).trim();
    // encontrar cierre balanceado
    let prof = 1, j = ab + 1;
    while (prof && j < bloque.length) { if (bloque[j] === "{") prof++; else if (bloque[j] === "}") prof--; j++; }
    const cuerpo = bloque.slice(ab + 1, j - 1);
    if (sel.startsWith("@media") || sel.startsWith("@supports")) out += `${sel} {\n${prefijar(cuerpo)}}\n`;
    else if (sel.startsWith("@")) out += `${sel} {${cuerpo}}\n`;
    else {
      const s = sel.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
        if (/^(html|body|:root)$/.test(x)) return ".pc";
        if (/^(html|body)\s/.test(x)) return x.replace(/^(html|body)/, ".pc");
        return `.pc ${x}`;
      }).join(",\n");
      out += `${s} {${cuerpo}}\n`;
    }
    i = j;
  }
  return out;
}
css = prefijar(css);

// ---------- Marcado ----------
let html = lineas(idx(/<!-- STEP BAR -->/), idx(/<!-- OVERLAY AGENTES DE IA -->/) - 1);
const overlay = lineas(idx(/<div class="generating-overlay"/), idx(/<div class="generating-overlay"/) + 4);
html = overlay + "\n" + html;
// quitar el cierre del wrapper
html = html.replace(/\n<\/div>\s*$/, "\n");
// barra de agentes: visible pero desactivada (Próximamente)
html = html.replace(/<div class="agents-toggle-bar" id="agents-toggle-bar" onclick="toggleAgentes\(\)" style="display:none;">/,
  '<div class="agents-toggle-bar agents-proximamente" id="agents-toggle-bar" style="display:none;" title="Disponible próximamente" aria-disabled="true">')
  .replace(/<div class="atb-sub">[^<]*<\/div>/, '<div class="atb-sub">5 agentes analizan, critican y optimizan tu prompt · disponible próximamente</div>')
  .replace(/<span class="atb-badge" id="agents-badge">PRO<\/span>/, '<span class="atb-badge" id="agents-badge">PRÓXIMAMENTE</span>')
  .replace(/<label class="atb-toggle" onclick="event.stopPropagation\(\)">\s*<input type="checkbox" id="agents-checkbox" onchange="toggleAgentes\(\)">/,
    '<label class="atb-toggle">\n        <input type="checkbox" id="agents-checkbox" disabled>');
html = html.replace(/onclick="copiarTextoPDF\(\)"/, 'onclick="copiarTextoPDF(event)"');
html = html.replace(/ondragover="pdfDragOver\(event\)"/, 'ondragover="pdfDragOver(event)" ondragleave="pdfDragLeave(event)"');
html = fuentes(html);
html = renombrar(html.replace(/animation:spin/g, "animation:pc-spin"));
// manejadores en línea → espacio de nombres window.EF
html = html.replace(/\b(on(?:click|change|drop|dragover|dragleave))="(?!event\.|document\.)(\w+)\(/g, '$1="EF.$2(');
const faltan = [...html.matchAll(/\bon\w+="(?!EF\.|document\.getElementById\('pdf-input'\)\.click\(\))[^"]*"/g)].map((m) => m[0]);
if (faltan.length) throw new Error("manejadores sin convertir: " + faltan.join(" | "));

// Humanizador (decisión D3): el nivel máximo busca naturalidad y voz propia, no evadir detectores de IA.
html = html.split('<small>Menos plantilla, más natural — incluye modo 🛡️ Anti-detector</small>').join('<small>Menos plantilla, más natural — incluye el nivel 🖋️ Voz propia</small>');
html = html.split('<option value="antidetector">🛡️ Anti-detector — máxima humanización</option>').join('<option value="antidetector">🖋️ Voz propia — máxima naturalidad</option>');
if (/Anti-detector/.test(html)) throw new Error("quedó una mención a «Anti-detector» en el marcado");

// ---------- Lógica ----------
const iniEstado = idx(/^\/\/ ── Estado global/), iniConAg = idx(/^async function generarConAgentes/);
const iniEjec = idx(/^function _ejecutarGeneracion/), iniGuardar = idx(/^\/\/ ── GUARDAR EN HISTORIAL/), iniRender = idx(/^\/\/ ── RENDERIZAR HISTORIAL/);
const finScript1 = idx(/^<\/script>/, iniRender) - 1;
const iniPdf = idx(/^\/\/ ── Estado PDF/), iniOverride = idx(/^const _guardarHistorialOriginal/), iniEmail = idx(/^\/\/ ── Registro de email/);
let js = [lineas(iniEstado, iniConAg - 1), lineas(iniEjec, iniGuardar - 1), lineas(iniRender, finScript1), lineas(iniPdf, iniOverride - 1), lineas(iniOverride + 1, iniEmail - 1)].join("\n\n");
js = js.replace(/document\.addEventListener\('DOMContentLoaded', initOtroSelects\);\n/, "");
// generarPrompt: el modo agentes está desactivado (Próximamente)
js = js.replace(/const modoAgentes = [^\n]*\n\n\s*if \(modoAgentes\) \{[\s\S]*?\} else \{\n([\s\S]*?)\n  \}\n\}/, (m, cuerpo) => cuerpo.replace(/^  /gm, "") + "\n}");
if (/modoAgentes|generarConAgentes|_construirPromptBase|llamarClaude/.test(js)) throw new Error("quedaron restos del modo agentes");
fs.mkdirSync(destino, { recursive: true });
const AJUSTES = `
/* ── Ajustes de integración EchoForge ── */
.pc { position: relative; z-index: 1; font-family: var(--font-sans), 'Inter', sans-serif; color: var(--t1); }
.pc .wrapper { padding-top: 8px; }
.pc .agents-proximamente { cursor: not-allowed; opacity: 0.6; }
.pc .agents-proximamente:hover { border-color: var(--border2); }
.pc .agents-proximamente .atb-toggle { pointer-events: none; }
@media (max-width: 560px) {
  .pc .step-label { display: none; }
  .pc .step-item.active .step-label { display: inline; }
  .pc .step-line { width: 16px; margin: 0 4px; }
}
`;
fs.writeFileSync(`${destino}/promptcraft.css`, "/* Estilos de Promptcraft v2.1, acotados a .pc (generado desde referencia/promptcraft-2.html) */\n" + css + AJUSTES);
fs.writeFileSync(`${destino}/marcado.ts`, "// Marcado del generador Promptcraft v2.1 (generado desde referencia/promptcraft-2.html).\n// Los manejadores en línea llaman a window.EF, que registra logica.js.\nexport const MARCADO = " + JSON.stringify(html) + ";\n");
fs.writeFileSync(`${destino}/logica-original.js`, js);
console.log("css", css.length, "html", html.length, "js", js.length, "anims", anims);

// ---------- Ajustes de integración ----------
const reemplazar = (s, a, b) => { if (!s.includes(a)) throw new Error("no se encontró: " + a.slice(0, 60)); return s.replace(a, b); };
let j = js;
// URL ?cat= al elegir categoría y al reiniciar
j = reemplazar(j, "  STATE.categoria = chip.dataset.cat;\n  STATE.ia = null;\n", "  STATE.categoria = chip.dataset.cat;\n  STATE.ia = null;\n  opciones.alCambiarCategoria?.(STATE.categoria);\n");
j = reemplazar(j, "  actualizarSteps(1);\n  // Reset PDF", "  opciones.alCambiarCategoria?.(null);\n  actualizarSteps(1);\n  // Reset PDF");
// historial: etiquetas completas, texto escapado y persistencia
j = reemplazar(j, "general:'🌐 General' };", "general:'🌐 General', excel:'📊 Excel', canva:'🎨 Canva' };");
j = reemplazar(j, "<span class=\"hist-cat\" style=\"background:#ffffff08;color:var(--t3)\">→ ${item.ia}</span>", "<span class=\"hist-cat\" style=\"background:#ffffff08;color:var(--t3)\">→ ${escaparHTML(item.ia)}</span>");
j = reemplazar(j, "<span class=\"hist-time\">${item.hora}</span>", "<span class=\"hist-time\">${escaparHTML(item.fecha ? item.fecha + ' · ' + item.hora : item.hora)}</span>");
j = reemplazar(j, "<div class=\"hist-preview\">${item.texto.replace(/\\n/g,' ')}</div>", "<div class=\"hist-preview\">${escaparHTML(item.texto.replace(/\\n/g,' '))}</div>");
j = reemplazar(j, "${catLabels[item.cat]}</span>", "${catLabels[item.cat] || '⚡ Prompt'}</span>");
j = reemplazar(j, "function limpiarHistorial() {\n  STATE.historial = [];", "function limpiarHistorial() {\n  STATE.historial = [];\n  try { localStorage.removeItem(LS_KEY); } catch {}");
// PDF: pdf.js se carga bajo demanda desde el paquete pdfjs-dist
j = reemplazar(j, "    if (typeof pdfjsLib === 'undefined') {", "    await cargarPdfJs();\n    if (typeof pdfjsLib === 'undefined') {");
j = reemplazar(j, "function copiarTextoPDF() {\n  if (!PDF_TEXTO) return;\n  navigator.clipboard.writeText(PDF_TEXTO).then(() => {\n    const btn = event.target;",
  "function copiarTextoPDF(evento) {\n  if (!PDF_TEXTO) return;\n  const btn = evento && evento.currentTarget;\n  navigator.clipboard.writeText(PDF_TEXTO).then(() => {\n    if (!btn) return;");
j = reemplazar(j, "function pdfDrop(e) {", "function pdfDragLeave(e) {\n  document.getElementById('pdf-dropzone').style.borderColor = 'var(--border2)';\n  document.getElementById('pdf-dropzone').style.background  = 'transparent';\n}\n\nfunction pdfDrop(e) {");
// Humanizador (decisión D3): sin objetivo de evadir detectores, sin errores intencionales ni anécdotas inventadas.
{
  const ini = j.indexOf("  antidetector: [\n    'OBJETIVO PRINCIPAL");
  const fin = j.indexOf("  ]\n};", ini);
  if (ini < 0 || fin < 0) throw new Error("no se encontró el nivel antidetector del humanizador");
  const vozPropia = [
    "El objetivo es un texto natural, claro y con voz propia: que suene a una persona que entiende el tema, no a una plantilla.",
    "Usa vocabulario variado y concreto; prefiere la palabra precisa a la genérica y evita muletillas como \"crucial\", \"fundamental\", \"es importante destacar\", \"cabe señalar\" o \"en el ámbito de\".",
    "Alterna oraciones cortas y largas según lo pida cada idea, sin un patrón repetido.",
    "Varía el inicio de cada párrafo y usa conectores solo cuando aporten; evita la cadena \"en primer lugar… además… por otro lado… finalmente\".",
    "Prioriza párrafos bien enlazados sobre listas; usa listas solo si el contenido realmente es una enumeración.",
    "Cuando haga falta una opinión, experiencia, ejemplo o dato que solo el autor puede aportar, NO lo inventes: deja una marca visible [COMPLETAR: …] para que el autor lo escriba.",
    "No inventes citas, fuentes, cifras ni anécdotas personales.",
    "No introduzcas errores a propósito: el texto debe ser correcto y fácil de leer.",
    "El resultado es un borrador para que el autor lo revise, lo complete con sus propias ideas y respete las reglas de su escuela o trabajo.",
  ];
  j = j.slice(0, ini) + "  antidetector: [\n" + vozPropia.map((t) => "    " + JSON.stringify(t) + ",").join("\n") + "\n" + j.slice(fin);
}
j = reemplazar(j, "antidetector: '🛡️ Anti-detector — máxima humanización'", "antidetector: '🖋️ Voz propia — máxima naturalidad'");
if (/GPTZero|Turnitin|Copyleaks|Anti-detector/.test(j)) throw new Error("quedó una mención a detectores de IA en la lógica");
const nombres = [...new Set([...html.matchAll(/EF\.(\w+)/g)].map((m) => m[1]))];
const logica = `/* eslint-disable */
// @ts-nocheck
// Lógica de Promptcraft v2.1, generada desde referencia/promptcraft-2.html y adaptada a EchoForge AI:
//  - sin vista de inicio ni modal (las páginas de Next.js los reemplazan);
//  - el modo Agentes queda visible pero desactivado (Próximamente);
//  - el historial se conserva en localStorage, la categoría se refleja en ?cat= y pdf.js (pdfjs-dist) se carga bajo demanda.
// Se monta una vez por visita a /generador y registra sus funciones en window.EF para los manejadores del marcado.

// pdf.js se sirve desde la propia app (paquete pdfjs-dist) y se carga solo al leer un PDF.
async function cargarPdfJs() {
  if (typeof window.pdfjsLib !== 'undefined') return;
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  window.pdfjsLib = pdfjs;
}

function escaparHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function montarGenerador(opciones = {}) {
${j.split("\n").map((l) => (l ? "  " + l : l)).join("\n")}

  // ── Arranque ──
  STATE.historial = cargarFavoritos().slice(0, 10);
  renderHistorial();
  if (opciones.categoriaInicial) {
    const chip = document.querySelector('.pc .cat-chip[data-cat="' + opciones.categoriaInicial + '"]');
    if (chip) selectCat(chip);
  }
  window.EF = { ${nombres.join(", ")}, estado: () => ({ categoria: STATE.categoria, ia: STATE.ia }) };
  return () => { delete window.EF; };
}
`;
fs.writeFileSync(`${destino}/logica.js`, logica);
fs.unlinkSync(`${destino}/logica-original.js`);
console.log("funciones expuestas:", nombres.length);
