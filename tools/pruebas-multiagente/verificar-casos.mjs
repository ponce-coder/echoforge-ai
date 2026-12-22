// Valida los 10 casos de casos.json (generados con el generador real por generar-casos.mjs).
//   node verificar-casos.mjs
import { CASOS } from "./casos.mjs";
import { separarBloque, unirBloque } from "./nucleo.mjs";

const CATEGORIAS = ["imagen", "texto", "documento", "video", "codigo", "general", "excel", "canva"];
let errores = 0;
const error = (m) => { errores++; console.log(`✖ ${m}`); };
if (CASOS.length !== 10) error(`Se esperaban 10 casos y hay ${CASOS.length}`);
const ids = new Set();
for (const c of CASOS) {
  if (ids.has(c.id)) error(`${c.id}: id repetido`); ids.add(c.id);
  if (!/^P\d+-[a-z-]+$/.test(c.id)) error(`${c.id}: id con formato inválido`);
  if (!CATEGORIAS.includes(c.cat)) error(`${c.id}: categoría desconocida ${c.cat}`);
  if (!["baja", "media", "alta"].includes(c.dificultad)) error(`${c.id}: dificultad inválida`);
  if (!c.ia || !c.foco) error(`${c.id}: falta IA destino o foco`);
  if (!c.camposUsuario || !Object.values(c.camposUsuario).some((v) => v.length > 20)) error(`${c.id}: faltan los datos del usuario`);
  if (typeof c.promptBase !== "string" || c.promptBase.length < 200) error(`${c.id}: prompt base vacío o demasiado corto`);
  const { cuerpo, bloque } = separarBloque(c.promptBase);
  if (unirBloque(cuerpo, bloque) !== c.promptBase) error(`${c.id}: los bloques protegidos no se recomponen`);
  if (!errores) console.log(`✔ ${c.id} (${c.cat} → ${c.ia}, ${c.dificultad}): ${c.promptBase.length} caracteres${bloque.length ? `, ${bloque.length} bloque(s) protegido(s)` : ""}`);
}
const dif = (d) => CASOS.filter((c) => c.dificultad === d).length;
console.log(`\nDificultad: ${dif("baja")} baja · ${dif("media")} media · ${dif("alta")} alta · categorías cubiertas: ${new Set(CASOS.map((c) => c.cat)).size}/8`);
console.log(errores ? `\n✖ ${errores} error(es)` : "\n✔ 10 casos válidos");
process.exit(errores ? 1 : 0);
