import type { Metadata } from "next";
import Link from "next/link";
import { Lista, PaginaLegal, Seccion } from "@/components/PaginaLegal";
import { CORREO_CONTACTO, DOMICILIO, RESPONSABLE } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones para usar el generador de prompts EchoForge AI.",
  alternates: { canonical: "/terminos" },
};

const Correo = () => <a href={`mailto:${CORREO_CONTACTO}`} className="text-cyan hover:underline">{CORREO_CONTACTO}</a>;
const T = ({ children }: { children: React.ReactNode }) => <strong className="text-t1">{children}</strong>;

export default function Terminos() {
  return (
    <PaginaLegal
      titulo="Términos y condiciones"
      intro={
        <p>
          <T>En resumen:</T> EchoForge AI es un generador de prompts gratuito que funciona en tu navegador. Lo que creas es tuyo y tú
          decides cómo usarlo. Úsalo de forma legal, sin dañar a nadie y respetando las reglas de tu escuela o trabajo. El servicio se
          ofrece «tal cual», sin garantías sobre lo que te responda otra IA.
        </p>
      }
    >
      <Seccion titulo="1. Aceptación y titular">
        <p>
          Estos términos regulan el uso del sitio y del generador EchoForge AI (el «Servicio»), cuyo titular es {RESPONSABLE}, con domicilio en {DOMICILIO} (el
          «Titular»). Al usar el Servicio aceptas estos términos, el <Link href="/privacidad" className="text-cyan hover:underline">Aviso de privacidad</Link> y
          la <Link href="/cookies" className="text-cyan hover:underline">Política de cookies</Link>. Si no estás de acuerdo, no uses el Servicio.
        </p>
      </Seccion>

      <Seccion titulo="2. Definiciones">
        <Lista>
          <li><T>Usuario:</T> cualquier persona que visita o usa el Servicio.</li>
          <li><T>Prompt:</T> el texto de instrucciones que el Servicio arma con lo que eliges y escribes, para usarlo en otra inteligencia artificial.</li>
          <li><T>Contenido del Usuario:</T> los textos, datos y archivos PDF que introduces en el Servicio.</li>
          <li><T>Servicios de terceros:</T> las IAs y plataformas ajenas al Titular (por ejemplo ChatGPT, Claude, Gemini, Midjourney o Canva) donde puedes usar un prompt.</li>
        </Lista>
      </Seccion>

      <Seccion titulo="3. Descripción del Servicio">
        <p>
          El generador gratuito arma prompts con plantillas que se ejecutan en tu navegador. <T>No contiene ni ejecuta una inteligencia
          artificial</T>, no envía tu Contenido del Usuario a servidores del Titular y no garantiza el resultado que obtengas al usar el
          prompt en un Servicio de terceros. Las funciones marcadas como «Próximamente» (Agentes de IA, cuentas, nube) todavía no están
          disponibles.
        </p>
      </Seccion>

      <Seccion titulo="4. Quién puede usarlo">
        <p>
          El Servicio puede usarse sin registro. Si eres menor de 18 años, úsalo con conocimiento de tu madre, padre o tutor, y pide su
          autorización antes de dejar tu correo en la lista de espera. Los Servicios de terceros pueden exigir una edad mínima propia.
        </p>
      </Seccion>

      <Seccion titulo="5. Uso aceptable">
        <p>Te comprometes a no usar el Servicio para:</p>
        <Lista>
          <li>Crear contenido ilegal, difamatorio, discriminatorio, violento, de acoso o que promueva daños a personas.</li>
          <li>Generar imágenes, videos o textos que suplanten a una persona real o la muestren sin su consentimiento, incluido contenido íntimo o sexual.</li>
          <li>Cualquier contenido que involucre la explotación de menores de edad.</li>
          <li>Infringir derechos de autor, marcas, secretos industriales o datos personales de terceros.</li>
          <li>Engañar, estafar o crear desinformación, incluidas suplantaciones de instituciones o documentos falsos.</li>
          <li>Intentar vulnerar, saturar, extraer de forma masiva o alterar el funcionamiento del sitio, o copiarlo para ofrecer un servicio idéntico.</li>
        </Lista>
        <p>
          También debes respetar las políticas de uso de cada Servicio de terceros en el que pegues un prompt. Ninguna plantilla del
          Servicio autoriza a incumplirlas.
        </p>
      </Seccion>

      <Seccion titulo="6. Uso académico y el Humanizador">
        <p>
          El Humanizador agrega instrucciones para que la IA escriba con un tono natural y con voz propia, y deja marcas{" "}
          <span className="font-mono text-[13px] text-t1">[COMPLETAR: …]</span> donde hacen falta tus propias ideas, experiencias o
          datos. <T>No está diseñado para ocultar el uso de IA ni para evadir detectores.</T>
        </p>
        <p>
          Eres responsable de cumplir las reglas de integridad académica de tu escuela o universidad, las de tu trabajo y las de la IA
          que uses, incluida la obligación de declarar el uso de IA cuando te lo pidan. Revisa y verifica todo texto generado antes de
          entregarlo.
        </p>
      </Seccion>

      <Seccion titulo="7. Tu contenido y tu responsabilidad">
        <p>
          Conservas todos los derechos sobre tu Contenido del Usuario y sobre los prompts que generes. Como el generador funciona en tu
          navegador, el Titular no los recibe ni los almacena. Declaras tener derecho a usar los textos y archivos que incluyas y eres el
          único responsable del uso que des a los prompts y a lo que produzcan los Servicios de terceros.
        </p>
      </Seccion>

      <Seccion titulo="8. Servicios de terceros">
        <p>
          El Titular no controla los Servicios de terceros ni responde por su disponibilidad, contenido, precios o tratamiento de datos.
          Los nombres y marcas de esas plataformas pertenecen a sus dueños y se mencionan solo para indicar compatibilidad; su mención no
          implica patrocinio ni asociación.
        </p>
      </Seccion>

      <Seccion titulo="9. Propiedad intelectual del Servicio">
        <p>
          El diseño, el código, las plantillas, los textos del sitio y la marca EchoForge AI pertenecen al Titular o se usan con
          autorización. Te damos permiso para usar el Servicio de forma personal o profesional conforme a estos términos; no se transfiere
          ningún otro derecho. Si nos envías sugerencias, podemos usarlas para mejorar el Servicio sin obligación de compensación.
        </p>
      </Seccion>

      <Seccion titulo="10. Lista de espera y comunicaciones">
        <p>
          Si te unes a la lista de espera, te escribiremos para avisarte del lanzamiento de los planes y las cuentas. Puedes pedir tu baja
          en cualquier momento escribiendo a <Correo />.
        </p>
      </Seccion>

      <Seccion titulo="11. Planes de pago futuros">
        <p>
          Los planes Estudiante y Plus todavía no están a la venta; sus precios y contenidos pueden cambiar antes del lanzamiento. Cuando
          se ofrezcan, conocerás antes de pagar el precio final en pesos mexicanos, lo que incluye cada plan, cómo se cancela y las
          condiciones de reembolso, conforme a la Ley Federal de Protección al Consumidor.
        </p>
      </Seccion>

      <Seccion titulo="12. Disponibilidad y cambios del Servicio">
        <p>
          El Titular puede actualizar, cambiar, limitar o suspender el Servicio, o alguna de sus funciones, en cualquier momento, por
          ejemplo por mantenimiento, seguridad o mejoras. Procuraremos avisar de los cambios importantes en el sitio.
        </p>
      </Seccion>

      <Seccion titulo="13. Exclusión de garantías">
        <p>
          El Servicio gratuito se ofrece «tal cual» y «según disponibilidad». No garantizamos que esté libre de errores o
          interrupciones, ni que los prompts produzcan un resultado concreto, exacto o apto para un fin determinado. Verifica siempre la
          información que obtengas de una IA.
        </p>
      </Seccion>

      <Seccion titulo="14. Limitación de responsabilidad">
        <p>
          En la medida máxima que permita la ley, el Titular no será responsable por daños indirectos, pérdida de datos, de calificaciones,
          de oportunidades o de ingresos derivados del uso o la imposibilidad de usar el Servicio, ni por lo que produzcan los Servicios de
          terceros. Nada en estos términos limita los derechos que te reconozca la ley aplicable, incluida la Ley Federal de Protección al
          Consumidor, ni la responsabilidad que la ley no permita excluir.
        </p>
      </Seccion>

      <Seccion titulo="15. Indemnización">
        <p>
          Si usas el Servicio en contra de estos términos o de la ley y eso provoca un reclamo de un tercero contra el Titular, te
          comprometes a responder por los daños y gastos razonables que se deriven, en la medida que lo permita la ley.
        </p>
      </Seccion>

      <Seccion titulo="16. Suspensión del acceso">
        <p>
          El Titular puede bloquear el acceso de quien incumpla estos términos, dañe el Servicio o lo use para perjudicar a terceros.
        </p>
      </Seccion>

      <Seccion titulo="17. Cambios a estos términos">
        <p>
          Podemos modificar estos términos. La versión vigente es la publicada en esta página, con su fecha de actualización. Si un cambio
          es importante, lo indicaremos en el sitio. Seguir usando el Servicio después de un cambio implica que lo aceptas.
        </p>
      </Seccion>

      <Seccion titulo="18. Disposiciones generales">
        <p>
          Si alguna cláusula se declara inválida, las demás seguirán vigentes. Que el Titular no ejerza un derecho en un momento dado no
          significa que renuncie a él. Estos términos, junto con el Aviso de privacidad y la Política de cookies, forman el acuerdo completo
          entre tú y el Titular sobre el Servicio gratuito.
        </p>
      </Seccion>

      <Seccion titulo="19. Ley aplicable y jurisdicción">
        <p>
          Estos términos se rigen por las leyes de los Estados Unidos Mexicanos. Para cualquier controversia, las partes se someten a los
          tribunales competentes con sede en Cuautitlán Izcalli, Estado de México, sin perjuicio del derecho de las personas consumidoras a acudir a la Procuraduría Federal del
          Consumidor (Profeco). Antes de cualquier reclamo te invitamos a escribirnos para buscar una solución.
        </p>
      </Seccion>

      <Seccion titulo="20. Contacto">
        <p>Para dudas, reportes o solicitudes sobre estos términos escribe a <Correo />.</p>
      </Seccion>
    </PaginaLegal>
  );
}
