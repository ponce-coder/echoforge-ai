// Proxy de Next.js 16 (antes "middleware"). Con Clerk configurado, pasa cada petición por clerkMiddleware
// para que auth() funcione en páginas y rutas de API; sin claves no hace nada.
import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const clerkActivo = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

export default clerkActivo ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  matcher: [
    // Todo salvo los archivos internos de Next.js y los estáticos
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
