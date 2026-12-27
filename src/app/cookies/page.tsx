import type { Metadata } from "next";
import Link from "next/link";
import BotonPreferencias from "@/components/BotonPreferencias";
import { Lista, PaginaLegal, Seccion } from "@/components/PaginaLegal";
import { CORREO_CONTACTO } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Política de cookies",
  description: "Qué guarda EchoForge AI en tu navegador, para qué y cómo cambiar tus preferencias.",
  alternates: { canonical: "/cookies" },
};

const filas: { nombre: string; tipo: string; para: string; duracion: string; quien: string }[] = [
  { nombre: "echoforge-ai_favoritos", tipo: "Almacenamiento local (necesario)", para: "Guardar tu historial de prompts en este navegador.", duracion: "Hasta que limpies el historial o los datos del navegador", quien: "EchoForge AI" },
  { nombre: "echoforge-ai_preferencias", tipo: "Almacenamiento local (necesario)", para: "Recordar si aceptaste o rechazaste las estadísticas.", duracion: "Hasta que borres los datos del navegador", quien: "EchoForge AI" },
  { nombre: "__session, __client_uat y similares", tipo: "Cookies necesarias (cuando las cuentas estén disponibles)", para: "Mantener tu sesión iniciada de forma segura.", duracion: "Mientras dure tu sesión", quien: "Clerk, Inc." },
  { nombre: "Vercel Web Analytics", tipo: "Estadísticas (opcional, sin cookies)", para: "Contar visitas y páginas vistas de forma anónima y agregada.", duracion: "No guarda nada en tu dispositivo; el identificador anónimo se renueva cada día", quien: "Vercel Inc." },
];

export default function Cookies() {
  return (
    <PaginaLegal
      titulo="Política de cookies"
      intro={
        <p>
          <strong className="text-t1">En resumen:</strong> EchoForge AI <strong className="text-t1">no usa cookies de publicidad ni de
          rastreo</strong>. Solo guarda en tu navegador lo necesario para que el sitio funcione, y mide visitas de forma anónima, sin
          cookies. Puedes rechazar esa medición cuando quieras.
        </p>
      }
    >
      <Seccion titulo="1. Qué son las cookies y tecnologías similares">
        <p>
          Las cookies son pequeños archivos que un sitio guarda en tu navegador. Tecnologías parecidas, como el almacenamiento local
          (localStorage), cumplen funciones similares. Esta política explica todas las que usa EchoForge AI.
        </p>
      </Seccion>

      <Seccion titulo="2. Lo que usamos">
        <div className="overflow-x-auto rounded-xl border border-border2">
          <table className="w-full min-w-[620px] text-left text-[13px]">
            <thead className="bg-card2 font-mono text-[11px] tracking-wide text-t3">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Para qué</th>
                <th className="px-4 py-3">Duración</th>
                <th className="px-4 py-3">De quién</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.nombre} className="border-t border-border align-top">
                  <td className="px-4 py-3 font-mono text-[12px] text-t1">{f.nombre}</td>
                  <td className="px-4 py-3">{f.tipo}</td>
                  <td className="px-4 py-3">{f.para}</td>
                  <td className="px-4 py-3">{f.duracion}</td>
                  <td className="px-4 py-3">{f.quien}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong className="text-t1">Necesarias:</strong> permiten funciones que pediste (tu historial y tu elección de privacidad). No
          requieren consentimiento y no salen de tu dispositivo.
        </p>
        <p>
          <strong className="text-t1">Estadísticas:</strong> nos dicen cuántas personas visitan el sitio y qué páginas usan, sin
          identificarte y sin cookies. Son opcionales.
        </p>
      </Seccion>

      <Seccion titulo="3. Lo que no usamos">
        <Lista>
          <li>Cookies de publicidad, de redes sociales o de seguimiento entre sitios.</li>
          <li>Cookies propias de sesión o de cuenta: por ahora no hay cuentas de usuario.</li>
          <li>Venta o cesión de datos de navegación a terceros.</li>
        </Lista>
      </Seccion>

      <Seccion titulo="4. Servicios de terceros que tu navegador contacta">
        <Lista>
          <li><strong className="text-t1">Google Fonts</strong>, para descargar las tipografías. Google recibe tu dirección IP como en cualquier descarga.</li>
          <li><strong className="text-t1">Formspree</strong>, solo si envías tu correo a la lista de espera.</li>
          <li><strong className="text-t1">Clerk</strong>, cuando inicias sesión (cuando las cuentas estén disponibles).</li>
          <li><strong className="text-t1">Stripe</strong>, solo si contratas un plan: el pago se hace en su página segura, con sus propias cookies para prevenir fraudes.</li>
        </Lista>
        <p>Ninguno de ellos usa cookies de publicidad en EchoForge AI.</p>
      </Seccion>

      <Seccion titulo="5. Cómo cambiar tus preferencias">
        <p>
          En tu primera visita te mostramos un aviso para elegir entre «Aceptar todas» y «Solo las necesarias». Puedes cambiar tu
          elección en cualquier momento:
        </p>
        <div>
          <BotonPreferencias className="rounded-xl border border-border2 px-4 py-2.5 text-[13px] font-medium text-t1 transition-colors hover:border-purple" />
        </div>
        <p>
          También puedes borrar el almacenamiento local desde la configuración de tu navegador. Si lo haces, perderás tu historial de
          prompts y volverá a aparecer el aviso.
        </p>
      </Seccion>

      <Seccion titulo="6. Cambios y contacto">
        <p>
          Si en el futuro usamos otras tecnologías (por ejemplo, al abrir cuentas de usuario), actualizaremos esta página y te
          volveremos a pedir tu elección cuando sea necesario. Dudas: <a href={`mailto:${CORREO_CONTACTO}`} className="text-cyan hover:underline">{CORREO_CONTACTO}</a>.
          Consulta también el <Link href="/privacidad" className="text-cyan hover:underline">Aviso de privacidad</Link>.
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
