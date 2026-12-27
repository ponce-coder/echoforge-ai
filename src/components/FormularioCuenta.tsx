// Inicio de sesión y registro: con Clerk muestra sus formularios; sin Clerk, la pantalla de "Próximamente".
import { SignIn, SignUp } from "@clerk/nextjs";
import CuentaProximamente from "@/components/CuentaProximamente";
import { clerkPublico } from "@/lib/servicios";

export default function FormularioCuenta({ tipo }: { tipo: "entrar" | "registro" }) {
  const titulo = tipo === "entrar" ? "Iniciar sesión" : "Crear cuenta";
  if (!clerkPublico) return <CuentaProximamente titulo={titulo} origen={`Página /${tipo === "entrar" ? "login" : "register"} EchoForge AI`} />;
  return (
    <div className="flex justify-center px-5 py-14">
      {tipo === "entrar" ? (
        <SignIn path="/login" signUpUrl="/register" fallbackRedirectUrl="/generador#agentes" />
      ) : (
        <SignUp path="/register" signInUrl="/login" fallbackRedirectUrl="/generador#agentes" />
      )}
    </div>
  );
}
