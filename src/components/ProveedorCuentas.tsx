// Envuelve la app con Clerk solo si hay claves; sin ellas el sitio funciona igual que la versión gratuita.
import { ClerkProvider } from "@clerk/nextjs";
import { esMX } from "@clerk/localizations";
import { clerkPublico } from "@/lib/servicios";

const apariencia = {
  variables: {
    colorPrimary: "#a78bfa",
    colorBackground: "#111126",
    colorForeground: "#f1f5f9",
    colorMutedForeground: "#94a3b8",
    colorInput: "#16213e",
    colorInputForeground: "#f1f5f9",
    colorNeutral: "#f1f5f9",
    borderRadius: "0.75rem",
    fontFamily: "inherit",
  },
};

export default function ProveedorCuentas({ children }: { children: React.ReactNode }) {
  if (!clerkPublico) return <>{children}</>;
  return (
    <ClerkProvider localization={esMX} appearance={apariencia} signInUrl="/login" signUpUrl="/register">
      {children}
    </ClerkProvider>
  );
}
