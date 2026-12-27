// Proveedor simulado: imita a los agentes sin llamar a ninguna API (costo US$ 0).
// Sirve para probar el flujo completo, los créditos y la interfaz antes de la etapa M1.
import type { Proveedor } from "./tipos";

const AVISO = "[Versión de demostración: esta mejora la produjo el simulador de EchoForge AI, sin una IA real.]";

export const proveedorSimulado: Proveedor = {
  simulado: true,
  async construir(datos, base, objeciones, previo) {
    const ia = datos.match(/IA destino: (.+)/)?.[1] ?? "la IA";
    if (objeciones?.length && previo) {
      return {
        prompt: `${previo}\n\nFORMATO DE ENTREGA\n- Entrega el resultado completo, con títulos claros y en el orden de la tarea.\n- Si te falta un dato, pregúntalo antes de inventarlo.`,
        cambios: ["Se precisó el formato de entrega", "Se pidió preguntar antes de inventar datos"],
      };
    }
    return {
      prompt: `${AVISO}\n\nActúa como un experto en la tarea y sigue estas instrucciones al pie de la letra en ${ia}.\n\n${base.trim()}\n\nANTES DE RESPONDER\n- Revisa que cumplas cada punto anterior.\n- Mantén el idioma y el tono que se piden.`,
      cambios: ["Se añadió un rol experto al inicio", "Se agregó una lista de verificación final"],
    };
  },
  async critico(_datos, _base, propuesto) {
    if (propuesto.includes("FORMATO DE ENTREGA")) return { veredicto: "aprobar", objeciones: [] };
    return {
      veredicto: "objeciones",
      objeciones: [
        { texto: "Falta precisar el formato de entrega (simulado).", bloqueante: true },
        { texto: "Podría mencionar la audiencia del resultado (simulado).", bloqueante: false },
      ],
    };
  },
  async verificador(_datos, _objeciones, corregido) {
    return corregido.includes("FORMATO DE ENTREGA") ? { resuelto: true, pendientes: [] } : { resuelto: false, pendientes: ["Formato de entrega"] };
  },
};
