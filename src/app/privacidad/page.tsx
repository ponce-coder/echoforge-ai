import type { Metadata } from "next";
import Link from "next/link";
import BotonPreferencias from "@/components/BotonPreferencias";
import { Lista, PaginaLegal, Seccion } from "@/components/PaginaLegal";
import { CORREO_CONTACTO, DOMICILIO, RESPONSABLE } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Qué datos trata EchoForge AI, para qué, con quién se comparten y cómo ejercer tus derechos.",
  alternates: { canonical: "/privacidad" },
};

const Correo = () => <a href={`mailto:${CORREO_CONTACTO}`} className="text-cyan hover:underline">{CORREO_CONTACTO}</a>;
const T = ({ children }: { children: React.ReactNode }) => <strong className="text-t1">{children}</strong>;

export default function Privacidad() {
  return (
    <PaginaLegal
      titulo="Aviso de privacidad integral"
      intro={
        <p>
          <T>En resumen:</T> el generador funciona dentro de tu navegador. Lo que escribes, tus PDF y tu historial <T>no se envían a
          nuestros servidores</T>. Solo tratamos tu correo si te unes a la lista de espera y, si no lo rechazas, datos anónimos de las
          visitas. No vendemos tus datos ni los usamos para publicidad.
        </p>
      }
    >
      <Seccion titulo="1. Identidad del responsable">
        <p>
          {RESPONSABLE}, titular de EchoForge AI (el «Responsable»), con domicilio en {DOMICILIO}, es responsable del tratamiento de tus datos personales conforme a
          la Ley Federal de Protección de Datos Personales en Posesión de los Particulares y demás normativa aplicable. Para cualquier
          asunto relacionado con este aviso, el medio de contacto es el correo <Correo />.
        </p>
      </Seccion>

      <Seccion titulo="2. Datos personales que tratamos">
        <Lista>
          <li><T>Lista de espera:</T> tu correo electrónico y la página desde la que te registraste, solo si decides enviarlos.</li>
          <li><T>Cuenta de usuario</T> (cuando las cuentas estén disponibles y decidas crear una): nombre, correo, foto de perfil si inicias sesión con Google, plan contratado y créditos usados.</li>
          <li><T>Pagos</T> (si contratas un plan): el procesador de pagos recibe tu tarjeta u otro medio de pago; nosotros solo vemos el estado de tu suscripción y tus facturas, nunca el número completo de tu tarjeta.</li>
          <li><T>Comunicaciones:</T> los datos que incluyas si nos escribes por correo (por ejemplo, tu nombre).</li>
          <li><T>Datos técnicos:</T> dirección IP, tipo de navegador y dispositivo, páginas visitadas, país aproximado y fecha y hora, que registran nuestro proveedor de alojamiento y, si no lo rechazas, el servicio de estadísticas.</li>
        </Lista>
        <p>
          <T>No tratamos datos personales sensibles</T> y no almacenamos datos completos de tarjetas.
        </p>
      </Seccion>

      <Seccion titulo="3. Lo que nunca sale de tu navegador">
        <Lista>
          <li>Los textos que escribes en el generador y los prompts que produce.</li>
          <li>Los PDF que subes: su texto se extrae en tu propio dispositivo y el archivo no se envía a ningún servidor.</li>
          <li>Tu historial de prompts, guardado en el almacenamiento local del navegador. Puedes borrarlo con «Limpiar historial».</li>
        </Lista>
        <p>
          Si copias un prompt en otra IA (ChatGPT, Claude, Gemini, Midjourney u otras), lo que compartas con ella se rige por la política
          de privacidad de ese servicio. Te recomendamos no incluir datos personales de terceros en tus prompts.
        </p>
      </Seccion>

      <Seccion titulo="4. Finalidades del tratamiento">
        <p><T>Finalidades primarias</T> (necesarias para el servicio que pides):</p>
        <Lista>
          <li>Avisarte del lanzamiento de los planes con Agentes de IA y de las cuentas de usuario, si te uniste a la lista de espera.</li>
          <li>Crear y administrar tu cuenta, darte acceso a los agentes de IA y llevar la cuenta de tus créditos.</li>
          <li>Cobrar tu suscripción, emitir comprobantes y atender aclaraciones de pago.</li>
          <li>Responder tus dudas, solicitudes y reportes.</li>
          <li>Mantener el sitio en funcionamiento, protegerlo contra abusos y atender requerimientos de autoridad.</li>
        </Lista>
        <p><T>Finalidad secundaria</T> (no es necesaria para el servicio):</p>
        <Lista>
          <li>Elaborar estadísticas anónimas y agregadas de visitas para saber qué páginas se usan y mejorar el sitio.</li>
        </Lista>
        <p>
          Puedes negarte a la finalidad secundaria en cualquier momento eligiendo «Solo las necesarias» en el aviso de cookies o aquí:{" "}
          <BotonPreferencias className="text-cyan hover:underline" />. Negarte no afecta el uso del generador.
        </p>
      </Seccion>

      <Seccion titulo="5. Encargados y transferencias">
        <p>Para operar el sitio usamos proveedores que tratan datos por nuestra cuenta (encargados), con servidores fuera de México:</p>
        <Lista>
          <li><T>Vercel Inc.</T> (Estados Unidos): alojamiento del sitio y estadísticas de visitas sin cookies.</li>
          <li><T>Formspree</T> (Estados Unidos): recepción de los correos de la lista de espera.</li>
          <li><T>Clerk, Inc.</T> (Estados Unidos): inicio de sesión y administración de cuentas, cuando estén disponibles.</li>
          <li><T>Stripe, Inc.</T> (Estados Unidos): procesamiento de pagos y suscripciones, cuando estén disponibles.</li>
          <li><T>Google LLC</T> (Estados Unidos): entrega de las tipografías (Google Fonts); tu navegador les solicita los archivos de fuentes.</li>
        </Lista>
        <p>
          Estas comunicaciones a encargados no requieren tu consentimiento. No realizamos transferencias de tus datos a terceros para
          fines propios de ellos, salvo las que exija una autoridad competente conforme a la ley.
        </p>
      </Seccion>

      <Seccion titulo="6. Cookies y tecnologías similares">
        <p>
          No usamos cookies de publicidad ni de rastreo. Usamos almacenamiento local para tu historial y tu elección de privacidad, y
          estadísticas sin cookies. El detalle está en la <Link href="/cookies" className="text-cyan hover:underline">Política de cookies</Link>.
        </p>
      </Seccion>

      <Seccion titulo="7. Conservación y seguridad">
        <p>
          Conservamos tu correo de la lista de espera hasta avisarte del lanzamiento o hasta que pidas su eliminación, lo que ocurra
          primero, y los correos que nos envíes el tiempo necesario para atenderlos. Los datos técnicos se conservan según los plazos de
          cada proveedor. Aplicamos medidas razonables de seguridad: conexión cifrada (HTTPS), proveedores con controles de seguridad y
          acceso restringido a la información.
        </p>
      </Seccion>

      <Seccion titulo="8. Derechos ARCO">
        <p>
          Tienes derecho a <T>acceder</T> a tus datos, <T>rectificarlos</T> si son inexactos, <T>cancelarlos</T> cuando consideres que
          no se requieren y <T>oponerte</T> a su tratamiento para fines específicos. Para ejercerlos, escribe a <Correo /> con el asunto
          «Derechos ARCO» e incluye:
        </p>
        <Lista>
          <li>Tu nombre y el correo con el que te registraste, para responderte.</li>
          <li>Una descripción clara del derecho que quieres ejercer y de los datos involucrados.</li>
          <li>Cualquier documento que ayude a localizar tus datos y, si actúas en nombre de otra persona, el documento que acredite la representación.</li>
        </Lista>
        <p>
          Te responderemos en un máximo de 20 días hábiles desde que recibamos tu solicitud y, si procede, la haremos efectiva dentro de
          los 15 días hábiles siguientes. El trámite es gratuito.
        </p>
      </Seccion>

      <Seccion titulo="9. Revocación del consentimiento y limitación del uso">
        <p>
          Puedes revocar tu consentimiento o pedir que limitemos el uso de tus datos (por ejemplo, darte de baja de la lista de espera)
          escribiendo a <Correo /> con el asunto «Revocación». Para las estadísticas basta con elegir «Solo las necesarias» en las
          preferencias de cookies.
        </p>
      </Seccion>

      <Seccion titulo="10. Menores de edad">
        <p>
          El generador puede usarse sin dar datos personales. Si eres menor de 18 años, pide a tu madre, padre o tutor que te autorice
          antes de dejar tu correo en la lista de espera. Si sabemos que recibimos datos de un menor sin esa autorización, los
          eliminaremos.
        </p>
      </Seccion>

      <Seccion titulo="11. Cambios a este aviso">
        <p>
          Podemos actualizar este aviso por cambios legales, en nuestros servicios (por ejemplo, al abrir cuentas o planes de pago) o en
          nuestros proveedores. Publicaremos la versión vigente en esta página con su fecha de actualización y, si un cambio requiere tu
          consentimiento, te lo pediremos.
        </p>
      </Seccion>

      <Seccion titulo="12. Autoridad">
        <p>
          Si consideras que tu derecho a la protección de datos personales ha sido vulnerado, puedes acudir a la autoridad competente en
          materia de protección de datos personales en México. Consulta también los{" "}
          <Link href="/terminos" className="text-cyan hover:underline">Términos y condiciones</Link>.
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
