// Bloques protegidos: partes del prompt base que los agentes no pueden reescribir
// (instrucciones de humanización y protección facial). Igual que en tools/pruebas-multiagente/nucleo.mjs.
export type Bloque = { marca: string; texto: string };

const PATRONES = [/\n\nINSTRUCCIONES DE HUMANIZACIÓN[\s\S]*?(?=\n\n|$)/, /\n\n\[FACE PRESERVATION[\s\S]*?\]/];

export function separarBloques(prompt: string): { cuerpo: string; bloques: Bloque[] } {
  const bloques: Bloque[] = [];
  let cuerpo = prompt;
  for (const re of PATRONES) {
    const m = cuerpo.match(re);
    if (m) {
      const marca = `{{BLOQUE_PROTEGIDO_${bloques.length + 1}}}`;
      bloques.push({ marca, texto: m[0].trim() });
      cuerpo = cuerpo.replace(m[0], `\n\n${marca}`);
    }
  }
  return { cuerpo, bloques };
}

export const unirBloques = (prompt: string, bloques: Bloque[]) => bloques.reduce((p, b) => p.replace(b.marca, b.texto), prompt);

/** Cada marcador debe aparecer exactamente una vez; si no, la salida del agente se descarta. */
export function marcasIntactas(prompt: string, bloques: Bloque[]) {
  return bloques.every((b) => prompt.split(b.marca).length - 1 === 1);
}
