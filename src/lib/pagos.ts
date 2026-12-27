// Stripe: suscripciones mensuales de los planes Estudiante y Plus. El estado de la suscripción se guarda
// en los metadatos del usuario de Clerk (ver src/lib/cuentas.ts), así que no hace falta otra base de datos.
import "server-only";
import Stripe from "stripe";
import { clerkClient } from "@clerk/nextjs/server";
import type { Plan, Privado, Publico } from "@/lib/cuentas";
import { stripeConfigurado, ventaPermitida } from "@/lib/servicios";

let cliente: Stripe | null = null;
export function stripe(): Stripe | null {
  if (!stripeConfigurado()) return null;
  cliente ??= new Stripe(process.env.STRIPE_SECRET_KEY!);
  return cliente;
}

/** Cliente de Stripe solo si se permite vender (ver ventaPermitida). El webhook y el portal usan stripe(). */
export const stripeVenta = (): Stripe | null => (ventaPermitida() ? stripe() : null);

export type PlanPago = Exclude<Plan, "gratis">;
export const precioDe = (plan: PlanPago) => (plan === "estudiante" ? process.env.STRIPE_PRECIO_ESTUDIANTE! : process.env.STRIPE_PRECIO_PLUS!);
export function planDePrecio(precio: string | undefined): PlanPago | null {
  if (precio && precio === process.env.STRIPE_PRECIO_ESTUDIANTE) return "estudiante";
  if (precio && precio === process.env.STRIPE_PRECIO_PLUS) return "plus";
  return null;
}

/** Copia el estado de una suscripción de Stripe a los metadatos del usuario de Clerk. */
export async function sincronizarSuscripcion(sub: Stripe.Subscription) {
  const userId = sub.metadata?.userId;
  if (!userId) return;
  const plan = planDePrecio(sub.items.data[0]?.price.id);
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const publicMetadata: Publico = { plan: plan ?? undefined, estadoSuscripcion: sub.status };
  const privateMetadata: Privado = { stripeCustomerId: customer };
  await (await clerkClient()).users.updateUserMetadata(userId, { publicMetadata, privateMetadata });
}
