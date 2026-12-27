// Planes y créditos: lógica pura (sin Clerk) para poder probarla y usarla en cualquier parte.
//   publicMetadata  (lo escribe solo el servidor; el navegador puede leerlo): plan, estado de la suscripción, invitación.
//   privateMetadata (solo servidor): cliente de Stripe y uso de créditos del mes.
export type Plan = "gratis" | "estudiante" | "plus";
export const CREDITOS_PLAN: Record<Plan, number> = { gratis: 0, estudiante: 40, plus: 80 };
/** Invitados del lanzamiento (decisión D1): créditos del plan Estudiante sin pagar. */
export const CREDITOS_INVITADO = 40;

export type Publico = { plan?: Plan; estadoSuscripcion?: string; invitado?: boolean };
export type Privado = { stripeCustomerId?: string; uso?: { periodo: string; usados: number } };

export const periodoActual = () => new Date().toISOString().slice(0, 7); // AAAA-MM (UTC)

export type Cuenta = { plan: Plan; invitado: boolean; limite: number; usados: number; restantes: number; profundo: boolean; estadoSuscripcion: string | null };

export function resumir(publico: Publico, privado: Privado): Cuenta {
  const activa = publico.estadoSuscripcion === "active" || publico.estadoSuscripcion === "trialing";
  const plan: Plan = activa && publico.plan ? publico.plan : "gratis";
  const invitado = Boolean(publico.invitado);
  const limite = Math.max(CREDITOS_PLAN[plan], invitado ? CREDITOS_INVITADO : 0);
  const usados = privado.uso?.periodo === periodoActual() ? privado.uso.usados : 0;
  return { plan, invitado, limite, usados, restantes: Math.max(0, limite - usados), profundo: plan === "plus", estadoSuscripcion: publico.estadoSuscripcion ?? null };
}

