"use client";

import { Analytics } from "@vercel/analytics/next";
import { estadisticasPermitidas } from "@/lib/preferencias";

/** Vercel Web Analytics (sin cookies). No envía nada si la persona rechazó las estadísticas. */
export default function Estadisticas() {
  return <Analytics beforeSend={(evento) => (estadisticasPermitidas() ? evento : null)} />;
}
