// Qué servicios externos están configurados. Sin claves, el sitio funciona igual que la versión gratuita:
// las cuentas y los cobros se activan solos cuando se agregan las variables de entorno en Vercel.
export const clerkPublico = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/** Solo en el servidor: Clerk necesita también la clave secreta. */
export const clerkConfigurado = () => clerkPublico && Boolean(process.env.CLERK_SECRET_KEY);

/** Solo en el servidor: Stripe necesita Clerk (para saber quién paga), la clave secreta, el secreto del webhook y los precios. */
export const stripeConfigurado = () =>
  clerkConfigurado() &&
  Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_PRECIO_ESTUDIANTE && process.env.STRIPE_PRECIO_PLUS);

/**
 * Solo en el servidor: ¿se pueden vender planes? Con claves de prueba de Stripe (sk_test_) siempre, para ensayar el cobro.
 * Con claves reales, solo cuando los agentes dejen de ser simulados: no se cobra por una demostración.
 */
export const ventaPermitida = () =>
  stripeConfigurado() && (process.env.STRIPE_SECRET_KEY!.startsWith("sk_test_") || (process.env.AGENTES_MODO ?? "simulado") !== "simulado");
