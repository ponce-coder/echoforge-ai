/**
 * Descarga Space Grotesk en negrita (TTF) desde Google Fonts para las imágenes generadas
 * (ícono e imagen para compartir). Se ejecuta al compilar, no en cada visita.
 */
export async function fuenteMarca(): Promise<ArrayBuffer> {
  const css = await (await fetch("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700")).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error("No se encontró la fuente Space Grotesk en formato TTF.");
  return (await fetch(url)).arrayBuffer();
}

export const opcionesFuente = (datos: ArrayBuffer) => [{ name: "Space Grotesk", data: datos, weight: 700 as const, style: "normal" as const }];
