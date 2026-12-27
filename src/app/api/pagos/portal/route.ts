// POST /api/pagos/portal — abre el portal de Stripe para cambiar de plan, actualizar la tarjeta o cancelar.
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { Privado } from "@/lib/cuentas";
import { stripe } from "@/lib/pagos";
import { URL_SITIO } from "@/lib/sitio";

export async function POST() {
  const s = stripe();
  if (!s) return Response.json({ error: "Los pagos todavía no están habilitados." }, { status: 503 });
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Inicia sesión." }, { status: 401 });
  const privado = (await (await clerkClient()).users.getUser(userId)).privateMetadata as Privado;
  if (!privado.stripeCustomerId) return Response.json({ error: "Todavía no tienes una suscripción." }, { status: 404 });
  const portal = await s.billingPortal.sessions.create({ customer: privado.stripeCustomerId, return_url: `${URL_SITIO}/cuenta`, locale: "es-419" });
  return Response.json({ url: portal.url });
}
