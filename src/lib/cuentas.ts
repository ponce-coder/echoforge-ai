// Lectura y escritura de planes y créditos en los metadatos del usuario de Clerk (no hace falta otra base de datos).
import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import type { Modo } from "@/lib/agentes/tipos";
import { CREDITOS_POR_MODO } from "@/lib/agentes/motor";
import { periodoActual, resumir, type Cuenta, type Privado, type Publico } from "@/lib/planes";

export type { Cuenta, Plan, Privado, Publico } from "@/lib/planes";

export async function leerCuenta(userId: string): Promise<Cuenta> {
  const u = await (await clerkClient()).users.getUser(userId);
  return resumir(u.publicMetadata as Publico, u.privateMetadata as Privado);
}

/** Reserva los créditos antes de ejecutar. Devuelve la cuenta actualizada o el motivo del rechazo. */
export async function reservarCreditos(userId: string, modo: Modo): Promise<{ ok: true; cuenta: Cuenta } | { ok: false; motivo: string; estado: number }> {
  const cliente = await clerkClient();
  const u = await cliente.users.getUser(userId);
  const cuenta = resumir(u.publicMetadata as Publico, u.privateMetadata as Privado);
  if (cuenta.limite === 0) return { ok: false, estado: 403, motivo: "Los agentes de IA están disponibles por invitación o con un plan de pago." };
  if (modo === "profundo" && !cuenta.profundo) return { ok: false, estado: 403, motivo: "El Modo Profundo está incluido en el plan Plus." };
  const costo = CREDITOS_POR_MODO[modo];
  if (cuenta.restantes < costo) return { ok: false, estado: 402, motivo: "Ya usaste tus créditos de este mes." };
  const usados = cuenta.usados + costo;
  await cliente.users.updateUserMetadata(userId, { privateMetadata: { uso: { periodo: periodoActual(), usados } } });
  return { ok: true, cuenta: { ...cuenta, usados, restantes: cuenta.limite - usados } };
}

/** Devuelve los créditos si la ejecución falló y se entregó el prompt base. */
export async function devolverCreditos(userId: string, modo: Modo) {
  const cliente = await clerkClient();
  const u = await cliente.users.getUser(userId);
  const privado = u.privateMetadata as Privado;
  if (privado.uso?.periodo !== periodoActual()) return;
  const usados = Math.max(0, privado.uso.usados - CREDITOS_POR_MODO[modo]);
  await cliente.users.updateUserMetadata(userId, { privateMetadata: { uso: { periodo: periodoActual(), usados } } });
}
