import type { Metadata } from "next";
import Link from "next/link";
import { Lista, PaginaLegal, Seccion } from "@/components/PaginaLegal";
import { CORREO_CONTACTO, RESPONSABLE } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Qué datos trata EchoForge AI, para qué, con quién se comparten y cómo ejercer tus derechos.",
  alternates: { canonical: "/privacidad" },
};

const Correo = () => <a href={`mailto:${CORREO_CONTACTO}`} className="text-cyan hover:underline">{CORREO_CONTACTO}</a>;

export default function Privacidad() {
  return (
    <PaginaLegal
      titulo="Aviso de privacidad"
      intro={
        <p>
          <strong className="text-t1">En resumen:</strong> el generador funciona dentro de tu navegador. Lo que escribes, tus PDF y tu
          historial <strong className="text-t1">no se envían a nuestros servidores</strong>. Solo tratamos tu correo si te unes a la lista
          de espera, y datos técnicos anónimos de las visitas.
        </p>
      }
    >
      <Seccion titulo="1. Responsable">
        <p>
          {RESPONSABLE} (en adelante, «EchoForge AI») es responsable del tratamiento de tus datos personales conforme a la Ley Federal de
          Protección de Datos Personales en Posesión de los Particulares y su normativa aplicable. Contacto: <Correo />.
        </p>
      </Seccion>

      <Seccion titulo="2. Datos que tratamos">
        <Lista>
          <li>
            <strong className="text-t1">Lista de espera:</strong> tu correo electrónico y la página desde la que te registraste, solo si
            decides enviarlos.
          </li>
          <li>
            <strong className="text-t1">Datos técnicos de la visita:</strong> dirección IP, tipo de navegador y dispositivo, páginas
            visitadas y fecha, que registran automáticamente nuestro proveedor de alojamiento y el servicio de estadísticas.
          </li>
        </Lista>
        <p>
          <strong className="text-t1">No tratamos datos personales sensibles.</strong> No pedimos tu nombre, teléfono ni datos de pago,
          y no hay cuentas de usuario por ahora.
        </p>
      </Seccion>

      <Seccion titulo="3. Lo que se queda en tu navegador">
        <Lista>
          <li>Los textos que escribes en el generador y los prompts que produce.</li>
          <li>Los PDF que subes: su texto se extrae en tu propio dispositivo y el archivo no sale de él.</li>
          <li>Tu historial de prompts, guardado en el almacenamiento local del navegador. Puedes borrarlo con «Limpiar historial».</li>
        </Lista>
        <p>
          Si copias un prompt y lo pegas en otra IA (ChatGPT, Claude, Gemini, Midjourney u otras), lo que compartas con ella se rige por
          la política de privacidad de ese servicio.
        </p>
      </Seccion>

      <Seccion titulo="4. Para qué usamos tus datos">
        <Lista>
          <li>Avisarte, una sola vez, cuando los planes con Agentes de IA o las cuentas estén disponibles (lista de espera).</li>
          <li>Mantener el sitio funcionando, protegerlo contra abusos y saber, de forma agregada, cuántas visitas recibe y qué páginas se usan.</li>
        </Lista>
        <p>No vendemos tus datos ni los usamos para publicidad.</p>
      </Seccion>

      <Seccion titulo="5. Con quién se comparten">
        <p>Usamos proveedores que tratan datos por nuestra cuenta y pueden alojarlos fuera de México:</p>
        <Lista>
          <li><strong className="text-t1">Vercel</strong> (Estados Unidos): alojamiento del sitio y estadísticas de visitas sin cookies.</li>
          <li><strong className="text-t1">Formspree</strong> (Estados Unidos): recepción de los correos de la lista de espera.</li>
          <li><strong className="text-t1">Google Fonts</strong> (Estados Unidos): entrega de las tipografías; tu navegador solicita los archivos de fuentes a Google.</li>
        </Lista>
        <p>
          Estas comunicaciones no requieren tu consentimiento porque son necesarias para prestar el servicio. Solo compartiríamos datos
          con autoridades cuando la ley lo exija.
        </p>
      </Seccion>

      <Seccion titulo="6. Cookies">
        <p>
          EchoForge AI no usa cookies propias de seguimiento ni de publicidad. Las estadísticas de Vercel funcionan sin cookies. El
          historial usa el almacenamiento local de tu navegador, que puedes borrar cuando quieras.
        </p>
      </Seccion>

      <Seccion titulo="7. Conservación">
        <p>
          Conservamos tu correo de la lista de espera hasta que te avisemos del lanzamiento o hasta que pidas su eliminación, lo que
          ocurra primero. Los datos técnicos se conservan según los plazos de cada proveedor.
        </p>
      </Seccion>

      <Seccion titulo="8. Tus derechos (ARCO) y cómo revocar tu consentimiento">
        <p>
          Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su uso, así como revocar tu consentimiento o limitar su
          uso, escribiendo a <Correo /> con el asunto «Derechos ARCO». Indica tu nombre, el correo registrado y qué solicitas.
          Responderemos en un máximo de 20 días hábiles. Si consideras que no atendimos tu solicitud, puedes acudir a la autoridad
          competente en materia de protección de datos personales.
        </p>
      </Seccion>

      <Seccion titulo="9. Menores de edad">
        <p>
          El generador puede usarse sin dar datos personales. Si eres menor de 18 años, pide a tu madre, padre o tutor que te autorice
          antes de dejar tu correo en la lista de espera.
        </p>
      </Seccion>

      <Seccion titulo="10. Cambios a este aviso">
        <p>
          Si cambia la forma en que tratamos tus datos (por ejemplo, al abrir cuentas de usuario o planes de pago), actualizaremos este
          aviso en esta misma página e indicaremos la fecha. Consulta también los <Link href="/terminos" className="text-cyan hover:underline">Términos de uso</Link>.
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
