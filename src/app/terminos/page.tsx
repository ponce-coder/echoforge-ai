import type { Metadata } from "next";
import Link from "next/link";
import { Lista, PaginaLegal, Seccion } from "@/components/PaginaLegal";
import { CORREO_CONTACTO, RESPONSABLE } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: "Condiciones para usar el generador de prompts EchoForge AI.",
  alternates: { canonical: "/terminos" },
};

export default function Terminos() {
  return (
    <PaginaLegal
      titulo="Términos de uso"
      intro={
        <p>
          <strong className="text-t1">En resumen:</strong> EchoForge AI es un generador de prompts gratuito. Los prompts que creas son
          tuyos, y tú decides cómo usarlos. Úsalo de forma legal y respetando las reglas de tu escuela o trabajo.
        </p>
      }
    >
      <Seccion titulo="1. Quién ofrece el servicio">
        <p>
          EchoForge AI es un proyecto de {RESPONSABLE}. Al usar el sitio aceptas estos términos. Si no estás de acuerdo, no lo uses.
          Contacto: <a href={`mailto:${CORREO_CONTACTO}`} className="text-cyan hover:underline">{CORREO_CONTACTO}</a>.
        </p>
      </Seccion>

      <Seccion titulo="2. Qué es EchoForge AI">
        <p>
          Una herramienta que arma prompts (instrucciones para otras inteligencias artificiales) a partir de lo que eliges y escribes. El
          generador gratuito funciona con plantillas dentro de tu navegador: no contiene ni ejecuta una IA, y no garantiza el resultado
          que te dé la IA en la que pegues el prompt.
        </p>
      </Seccion>

      <Seccion titulo="3. Uso permitido">
        <p>Puedes usar EchoForge AI para fines personales, académicos y profesionales. No está permitido:</p>
        <Lista>
          <li>Generar contenido ilegal, que suplante a otra persona, que acose, discrimine o vulnere derechos de terceros.</li>
          <li>Crear imágenes o videos de personas reales sin su autorización.</li>
          <li>Intentar dañar, saturar o vulnerar el sitio, o copiarlo para ofrecer un servicio idéntico.</li>
        </Lista>
      </Seccion>

      <Seccion titulo="4. Uso académico y la función «Humanizar»">
        <p>
          Tú eres responsable de cumplir las reglas de integridad académica de tu escuela o universidad y las condiciones de la IA que
          uses. Las funciones de humanización ayudan a que un texto suene más natural; no sustituyen tu propio trabajo ni autorizan a
          presentar como propio un texto que tus reglas académicas no permitan.
        </p>
      </Seccion>

      <Seccion titulo="5. Tus contenidos">
        <p>
          Lo que escribes y los prompts que generas te pertenecen. Como el generador funciona en tu navegador, no los recibimos ni los
          guardamos. Asegúrate de tener derecho a usar los textos y PDF que incluyas.
        </p>
      </Seccion>

      <Seccion titulo="6. Propiedad del sitio">
        <p>
          El diseño, el código, las plantillas y la marca EchoForge AI pertenecen a su titular. Los nombres de otras IAs y servicios que
          aparecen en el sitio son marcas de sus respectivos dueños y se mencionan solo para indicar compatibilidad.
        </p>
      </Seccion>

      <Seccion titulo="7. Planes futuros">
        <p>
          Los planes Estudiante y Plus con Agentes de IA todavía no están disponibles. Sus precios pueden cambiar antes del lanzamiento y
          tendrán condiciones propias que conocerás antes de pagar.
        </p>
      </Seccion>

      <Seccion titulo="8. Sin garantías y límite de responsabilidad">
        <p>
          El servicio se ofrece gratis y «tal cual». Puede tener errores o interrupciones, y podemos cambiarlo o suspenderlo. En la medida
          que la ley lo permita, no respondemos por daños derivados del uso de los prompts o de los resultados de otras IAs.
        </p>
      </Seccion>

      <Seccion titulo="9. Privacidad">
        <p>
          El tratamiento de datos personales se describe en el <Link href="/privacidad" className="text-cyan hover:underline">Aviso de privacidad</Link>.
        </p>
      </Seccion>

      <Seccion titulo="10. Cambios y ley aplicable">
        <p>
          Podemos actualizar estos términos; la versión vigente es la publicada en esta página. Se rigen por las leyes de los Estados
          Unidos Mexicanos.
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
