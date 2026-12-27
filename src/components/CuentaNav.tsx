"use client";

import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { clerkPublico } from "@/lib/servicios";

/** Acceso a la cuenta en la barra de navegación (solo si Clerk está configurado). */
export default function CuentaNav() {
  if (!clerkPublico) return null;
  return (
    <>
      <Show when="signed-out">
        <Link href="/login" className="px-3 py-2 text-[13px] font-medium text-t2 hover:text-t1">
          Entrar
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href="/cuenta" className="hidden px-3 py-2 text-[13px] font-medium text-t2 hover:text-t1 sm:inline-block">
          Mi cuenta
        </Link>
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link label="Mi cuenta y créditos" labelIcon={<span aria-hidden>✨</span>} href="/cuenta" />
          </UserButton.MenuItems>
        </UserButton>
      </Show>
    </>
  );
}
