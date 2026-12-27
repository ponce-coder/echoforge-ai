// POST /api/agentes — mejora un prompt con el flujo de agentes (Modo Inteligente / Profundo).
// Usa el proveedor simulado (costo US$ 0) salvo que AGENTES_MODO=real. Con Clerk configurado exige sesión y créditos.
import { auth } from "@clerk/nextjs/server";
import { ejecutar, MAX_CARACTERES } from "@/lib/agentes/motor";
import { obtenerProveedor } from "@/lib/agentes/proveedor";
import type { Entrada, Modo } from "@/lib/agentes/tipos";
import { devolverCreditos, reservarCreditos } from "@/lib/cuentas";
import { clerkConfigurado } from "@/lib/servicios";

const error = (estado: number, mensaje: string) => Response.json({ error: mensaje }, { status: estado });
const texto = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.length <= max ? v : null);

export const maxDuration = 120;

export async function POST(request: Request) {
  if (!obtenerProveedor("inteligente")) return error(503, "Los agentes de IA todavía no están habilitados.");

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = await request.json();
  } catch {
    return error(400, "Solicitud inválida.");
  }
  const prompt = texto(cuerpo.prompt, MAX_CARACTERES);
  const categoria = texto(cuerpo.categoria, 40);
  const ia = texto(cuerpo.ia, 60);
  const modo: Modo | null = cuerpo.modo === "inteligente" || cuerpo.modo === "profundo" ? cuerpo.modo : null;
  if (!prompt) return error(400, `Genera primero un prompt (máximo ${MAX_CARACTERES.toLocaleString("es-MX")} caracteres).`);
  if (!categoria || !ia || !modo) return error(400, "Faltan la categoría, la IA destino o el modo.");
  const entrada: Entrada = { prompt, categoria, ia, modo };
  const proveedor = obtenerProveedor(modo)!;

  // Sin cuentas configuradas solo se permite la simulación, que no cuesta nada.
  if (!clerkConfigurado()) {
    if (!proveedor.simulado) return error(503, "Los agentes de IA requieren cuentas de usuario.");
    return Response.json(await ejecutar(entrada, proveedor));
  }

  const { userId } = await auth();
  if (!userId) return error(401, "Inicia sesión para usar los agentes de IA.");
  const reserva = await reservarCreditos(userId, modo);
  if (!reserva.ok) return error(reserva.estado, reserva.motivo);

  const resultado = await ejecutar(entrada, proveedor);
  if (proveedor.registro) {
    // Registro de costos sin contenido del usuario (sección 9 de la arquitectura).
    console.log(JSON.stringify({ evento: "agentes", modo, estado: resultado.estado, costoUSD: Number(proveedor.registro.costoUSD.toFixed(6)), pasos: proveedor.registro.pasos }));
  }
  if (resultado.estado === "degradado") {
    await devolverCreditos(userId, modo);
    return Response.json({ ...resultado, creditos: 0, restantes: reserva.cuenta.restantes + resultado.creditos });
  }
  return Response.json({ ...resultado, restantes: reserva.cuenta.restantes });
}
