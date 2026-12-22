// Los 10 casos de la etapa comparativa. Sus prompts base vienen del generador REAL de la app (casos.json,
// producido por generar-casos.mjs) y se validan con verificar-casos.mjs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const CASOS = JSON.parse(fs.readFileSync(path.join(AQUI, "casos.json"), "utf8"));
