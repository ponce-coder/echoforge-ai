// POST /api/pagos/webhook — Stripe avisa aquí de altas, cambios y cancelaciones de suscripciones.
// La firma se verifica con STRIPE_WEBHOOK_SECRET; sin firma válida no se toca ninguna cuenta.
import type Stripe from "stripe";
import { sincronizarSuscripcion, stripe } from "@/lib/pagos";

export async function POST(request: Request) {
  const s = stripe();
  if (!s) return new Response("Pagos no habilitados", { status: 503 });
  const firma = request.headers.get("stripe-signature");
  if (!firma) return new Response("Falta la firma", { status: 400 });

  let evento: Stripe.Event;
  try {
    evento = s.webhooks.constructEvent(await request.text(), firma, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Firma inválida", { status: 400 });
  }

  switch (evento.type) {
    case "checkout.session.completed": {
      const sesion = evento.data.object;
      if (sesion.mode === "subscription" && sesion.subscription) {
        const id = typeof sesion.subscription === "string" ? sesion.subscription : sesion.subscription.id;
        await sincronizarSuscripcion(await s.subscriptions.retrieve(id));
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await sincronizarSuscripcion(evento.data.object);
      break;
  }
  return Response.json({ recibido: true });
}
