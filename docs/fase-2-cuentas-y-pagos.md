# Fase 2: cuentas, pagos y agentes

Fecha: 27 de diciembre de 2026.

## Estado

| Pieza | Estado |
|---|---|
| Agentes de IA (`/api/agentes` y el panel «Mejorar con agentes» en `/generador`) | **En producción, en modo simulado.** El modo real (API de Claude) ya está programado y probado con respuestas simuladas, pero **apagado**: se enciende con la etapa M1 (sección 4), que necesita tu aprobación expresa |
| Cuentas (Clerk) | **Activas** desde el 27 de diciembre de 2026 (instancia de desarrollo) |
| Pagos (Stripe) | **Activos en modo de prueba** desde el 27 de diciembre de 2026. Compra de prueba del plan Estudiante verificada de punta a punta |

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
   **Ojo:** el valor de `STRIPE_PRECIO_…` es el ID del **precio** (`price_…`), no el del producto (`prod_…`). Está en la página del producto → sección «Precios» → el renglón del precio.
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

### 4. Activar los agentes reales (etapa M1)
El código ya está listo. Sigue la ruta escalonada «Haiku primero» de `docs/arquitectura-multiagente.md`:

| Modo | Constructor | Crítico | Corrector y verificador |
|---|---|---|---|
| Inteligente (1 crédito) | Haiku 5.5 · low | Sonnet 5.5 · low | Sonnet 5.5 · low |
| Profundo (3 créditos, plan Plus) | Sonnet 5.5 · low | Opus 5.5 · low | Opus 5.5 · low |

- Los errores transitorios se reintentan hasta 2 veces con el mismo modelo. Un rechazo por seguridad no se reintenta: se entrega el prompt base y se devuelven los créditos (decisión D4).
- Cada ejecución deja en los registros de Vercel una línea `{"evento":"agentes",…}` con los modelos, los tokens y el costo en US$. No guarda el contenido del usuario.
- Sin cuentas configuradas, el modo real no se ejecuta.

Pasos, **solo cuando apruebes la etapa M1**:
1. En console.anthropic.com crea la organización, compra créditos y fija un **límite de gasto mensual** (por ejemplo US$ 15).
2. Crea una clave de API y guárdala en Vercel como `ANTHROPIC_API_KEY` (Producción, secreta).
3. Cambia `AGENTES_MODO` a `real` en Vercel y vuelve a desplegar.
4. Haz unas pruebas con tu cuenta y revisa en los registros el costo de cada ejecución antes de abrir la venta.

Para apagarlo en cualquier momento, regresa `AGENTES_MODO` a `simulado` y vuelve a desplegar.

## Límites conocidos
- La reserva de créditos lee y escribe los metadatos de Clerk sin bloqueo. Dos ejecuciones simultáneas de la misma persona podrían contarse como una. Con el modo real se puede pasar a un almacén con operaciones atómicas.
- Las páginas `/precios` y `/cuenta` detectan las claves al compilar. Por eso hay que volver a desplegar después de agregarlas.
