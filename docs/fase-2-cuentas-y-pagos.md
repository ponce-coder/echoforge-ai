# Fase 2: cuentas, pagos y agentes

Fecha: 27 de diciembre de 2026.

## Estado

| Pieza | Estado |
|---|---|
| Agentes de IA (`/api/agentes` y el panel «Mejorar con agentes» en `/generador`) | **Listo, en modo simulado.** No llama a ninguna IA y cuesta US$ 0. El modo real llega con la etapa M1, que necesita tu aprobación expresa |
| Cuentas (Clerk) | **Listo en el código.** Se activa cuando agregues las claves en Vercel |
| Pagos (Stripe) | **Listo en el código.** Se activa cuando agregues las claves en Vercel (también requiere Clerk) |

Sin claves, el sitio sigue igual que hoy: generador gratis, `/login` y `/register` con la lista de espera, y Precios con «Disponible pronto».

## Cómo funciona

- **Planes y créditos.** Se guardan en los metadatos del usuario de Clerk, sin otra base de datos.
  - Estudiante: 40 créditos al mes.
  - Plus: 80 créditos al mes y Modo Profundo.
  - Modo Inteligente cuesta 1 crédito y Modo Profundo 3.
  - Los créditos se renuevan el día 1 de cada mes (UTC).
  - Si los agentes fallan y se entrega el prompt original, el crédito se devuelve.
- **Invitados (decisión D1).** Un usuario con `{"invitado": true}` en sus metadatos públicos recibe 40 créditos al mes sin pagar.
- **Suscripciones.**
  - Stripe Checkout cobra la suscripción mensual en MXN.
  - El webhook `/api/pagos/webhook` copia el plan y el estado de la suscripción a Clerk.
  - En `/cuenta`, el usuario ve sus créditos y abre el portal de Stripe para cambiar de plan, actualizar su tarjeta o cancelar.
- **Bloques protegidos.** Los agentes no pueden alterar las instrucciones de humanización ni de protección facial. Si lo hacen, se entrega el prompt original.

## Lo que necesitas hacer tú (en este orden)

### 1. Clerk (cuentas)
1. Crea una cuenta en https://clerk.com y una aplicación llamada «EchoForge AI».
2. En **User & authentication**, activa el correo electrónico y, si quieres, el inicio con Google.
3. En **Paths**, pon `/login` para iniciar sesión y `/register` para crear cuenta.
4. Copia las claves de **API Keys** y agrégalas en Vercel (Settings → Environment Variables, entorno *Production*):
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `NEXT_PUBLIC_CLERK_KEYLESS_DISABLED=1`
5. En Vercel, vuelve a desplegar: Deployments → ⋯ → Redeploy.
6. Para invitar a alguien: en Clerk, abre Users → el usuario → Metadata → Public y escribe `{"invitado": true}`.

### 2. Stripe (pagos). Empieza en modo de prueba
1. Crea una cuenta en https://dashboard.stripe.com con país México.
2. En **Product catalog**, crea dos productos con precio recurrente mensual en MXN:
   - «EchoForge AI Estudiante» a $49.
   - «EchoForge AI Plus» a $85.

   Copia el ID de cada precio (empieza con `price_`).
3. En **Developers → Webhooks**, crea un endpoint:
   - URL: `https://echoforge-ai-brown.vercel.app/api/pagos/webhook`.
   - Eventos: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` y `customer.subscription.deleted`.

   Copia el *signing secret* (empieza con `whsec_`).
4. En **Settings → Billing → Customer portal**, activa el portal y permite cancelar y cambiar de plan.
5. Agrega en Vercel:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRECIO_ESTUDIANTE`
   - `STRIPE_PRECIO_PLUS`

   Luego vuelve a desplegar.
6. Prueba con la tarjeta `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
7. Para cobrar de verdad:
   - Activa la cuenta con tu RFC y tu cuenta bancaria.
   - Repite los pasos 2 a 5 en modo *live* y reemplaza las claves de prueba por las de producción.

### 3. Antes de cobrar
- Revisa con un abogado o contador:
  - los términos (reembolsos y cancelación);
  - el aviso de privacidad (ya menciona a Clerk y Stripe);
  - si los precios deben incluir IVA y cómo vas a facturar (CFDI).
- La etapa M1 (agentes reales) sigue pendiente. Mientras tanto, el panel muestra «Demostración» y no cobra nada aunque tengas Stripe activo.
  - **Candado de venta:** con claves de prueba de Stripe (`sk_test_`) puedes ensayar todo el cobro. Con claves reales (`sk_live_`), el sitio **no vende planes** mientras los agentes sigan en modo simulado: Precios sigue mostrando «Disponible pronto» y el checkout responde que los planes aún no están a la venta.

## Límites conocidos
- La reserva de créditos lee y escribe los metadatos de Clerk sin bloqueo. Dos ejecuciones simultáneas de la misma persona podrían contarse como una. Con el modo real se puede pasar a un almacén con operaciones atómicas.
- Las páginas `/precios` y `/cuenta` detectan las claves al compilar. Por eso hay que volver a desplegar después de agregarlas.
