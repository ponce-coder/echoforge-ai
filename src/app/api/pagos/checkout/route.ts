// POST /api/pagos/checkout { plan } — abre Stripe Checkout para suscribirse.
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { Privado } from "@/lib/cuentas";
import { precioDe, stripeVenta, type PlanPago } from "@/lib/pagos";
import { URL_SITIO } from "@/lib/sitio";

export async function POST(request: Request) {
  const s = stripeVenta();
  if (!s) return Response.json({ error: "Los planes todavía no están a la venta." }, { status: 503 });
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Inicia sesión para suscribirte." }, { status: 401 });

  const { plan } = (await request.json().catch(() => ({}))) as { plan?: string };
  if (plan !== "estudiante" && plan !== "plus") return Response.json({ error: "Plan desconocido." }, { status: 400 });

  const usuario = await (await clerkClient()).users.getUser(userId);
  const privado = usuario.privateMetadata as Privado;
  const correo = usuario.primaryEmailAddress?.emailAddress;
  const sesion = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: precioDe(plan as PlanPago), quantity: 1 }],
    client_reference_id: userId,
    ...(privado.stripeCustomerId ? { customer: privado.stripeCustomerId } : { customer_email: correo }),
    subscription_data: { metadata: { userId } },
    metadata: { userId, plan },
    locale: "es-419",
    allow_promotion_codes: true,
    success_url: `${URL_SITIO}/cuenta?pago=ok`,
    cancel_url: `${URL_SITIO}/precios?pago=cancelado`,
  });
  return Response.json({ url: sesion.url });
}
