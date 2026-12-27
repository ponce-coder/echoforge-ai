import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import BotonPago from "@/components/BotonPago";
import MarcoPagina from "@/components/MarcoPagina";
import { leerCuenta } from "@/lib/cuentas";
import { clerkConfigurado, ventaPermitida } from "@/lib/servicios";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const NOMBRES = { gratis: "Gratis", estudiante: "Estudiante", plus: "Plus" } as const;
const boton = "w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-60";

export default async function Cuenta({ searchParams }: { searchParams: Promise<{ pago?: string }> }) {
  if (!clerkConfigurado()) notFound();
  const { userId } = await auth();
  if (!userId) redirect("/login");
  const [cuenta, { pago }] = await Promise.all([leerCuenta(userId), searchParams]);
  const venta = ventaPermitida();
  const pct = cuenta.limite ? Math.round((cuenta.usados / cuenta.limite) * 100) : 0;

  return (
    <MarcoPagina>
      <div className="mx-auto max-w-[620px] px-5 py-14">
        <h1 className="mb-6 font-display text-[30px] font-bold tracking-tight">Mi cuenta</h1>
        {pago === "ok" && (
          <p role="status" className="mb-5 rounded-xl border border-green/30 bg-green/5 px-4 py-3 text-[13.5px] text-green">
            ¡Gracias! Tu pago se está confirmando; tu plan se actualizará en unos segundos.
          </p>
        )}
        <div className="rounded-2xl border border-border2 bg-card p-6 shadow-neo">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] text-t3">Plan actual</p>
              <p className="font-display text-[22px] font-bold">{NOMBRES[cuenta.plan]}{cuenta.invitado && cuenta.plan === "gratis" ? " · Invitado" : ""}</p>
            </div>
            {cuenta.estadoSuscripcion && cuenta.estadoSuscripcion !== "active" && (
              <span className="rounded-full bg-pink/10 px-3 py-1 font-mono text-[10px] text-pink">{cuenta.estadoSuscripcion.toUpperCase()}</span>
            )}
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-[12.5px] text-t2">
              <span>Créditos de este mes</span>
              <span>{cuenta.restantes} de {cuenta.limite} disponibles</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-card2">
              <div className="h-full rounded-full bg-linear-to-r from-[#22d3ee] to-[#a78bfa]" style={{ width: `${100 - pct}%` }} />
            </div>
            <p className="mt-2 text-[12px] text-t3">Modo Inteligente: 1 crédito · Modo Profundo: 3 créditos {cuenta.profundo ? "" : "(plan Plus)"}. Se renuevan el día 1 de cada mes.</p>
          </div>

          <div className="mt-6 grid gap-3">
            <Link href="/generador#agentes" className={`${boton} bg-linear-to-r from-[#22d3ee] via-[#a78bfa] to-[#f0abfc] text-center text-white`}>
              ✨ Usar los agentes
            </Link>
            {venta && cuenta.plan === "gratis" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <BotonPago accion="checkout" plan="estudiante" className={`${boton} border border-purple/40 text-t1`}>Estudiante · $49/mes</BotonPago>
                <BotonPago accion="checkout" plan="plus" className={`${boton} border border-purple/40 text-t1`}>Plus · $85/mes</BotonPago>
              </div>
            )}
            {venta && cuenta.estadoSuscripcion && (
              <BotonPago accion="portal" className={`${boton} border border-border2 text-t2`}>Administrar suscripción y facturas</BotonPago>
            )}
          </div>
        </div>
      </div>
    </MarcoPagina>
  );
}
