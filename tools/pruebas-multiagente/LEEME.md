# Banco de pruebas multiagente · EchoForge AI

Herramienta independiente para comparar la arquitectura escalonada **"Haiku primero"** con la **referencia Opus 5.5** (documento `docs/arquitectura-multiagente.md`, secciones 14 y 20) en Modo Inteligente, con evaluación ciega.

- **No forma parte de la aplicación.** Next.js no importa nada de esta carpeta.
- Usa el SDK oficial `@anthropic-ai/sdk` (dependencia de desarrollo) con `maxRetries: 0`: los reintentos los decide el banco, porque cada intento lleva su propia reserva. En modo simulado el SDK recibe respuestas de `simulador.mjs`, así que la simulación recorre **el mismo camino** que el modo real.
- **Sin credenciales en el código.** La clave se lee de `ANTHROPIC_API_KEY` o la inyecta el proxy del entorno.

**Estado:** verificado en simulación. **Gasto real: US$ 0,00.** No hay libro real iniciado ni acceso a la API.

---

## Protecciones de gasto

| Protección | Cómo funciona |
|---|---|
| **Puerta en el núcleo** | La autorización vive en `nucleo.mjs`, no en `ejecutar.mjs`. Ningún script puede enviar una petición real sin `autorizarGastoReal()`, que valida la frase contra el libro y la registra en él. El modo real solo acepta la carpeta canónica `datos/real/` |
| **Confirmación de un solo uso** | Frase `AUTORIZO <etapa> HASTA US$ <presupuesto> CODIGO <xxxxxx>`. El código sale del último evento del libro y cambia con cada evento, así que una frase vieja o una variable `CONFIRMACION_GASTO_REAL` olvidada no autoriza nada |
| **Modo explícito** | `--modo=simulado\|real` es obligatorio. Cada modo tiene su carpeta, su libro, sus respuestas y sus resultados. El informe se niega a mezclar modos o etapas |
| **Libro encadenado** | `diario.jsonl` con hashes encadenados y `fsync`. El ancla local (`ancla.json`) y el ancla externa (`~/.echoforge-pruebas/`) detectan borrados, recortes, sustituciones y copias anteriores. El libro registra dónde está su ancla externa: si falta, se detiene |
| **Tope en la lectura** | Un libro real con presupuesto mayor que US$ 12,60 se rechaza al leerlo, aunque su cadena sea válida |
| **No se reinicia** | `iniciar` se niega si ya hay rastros del libro, o si el historial de git contiene un libro real (borrar `datos/real/` no devuelve el presupuesto). Exige declarar el gasto que ya muestra la consola de Anthropic y lo descuenta |
| **Versionado obligatorio** | `ejecutar.mjs --modo=real` se niega a empezar si `datos/real/` tiene cambios sin commit: el libro de cada etapa debe quedar en git antes de gastar más |
| **Reserva del peor caso** | Antes de cada intento se reserva: entrada completa (sistema + mensaje + esquema JSON + 500 tokens) a 3 caracteres por token y al precio más alto de entrada, más `max_tokens` completo de salida. Solo se llama si gastado + comprometido + reserva ≤ límite operativo (US$ 12,22 = 12,60 − 3 %) |
| **Liquidación** | Con `usage` se liquida el costo real. Si supera la reserva, se registra y **se detiene todo** |
| **Anulación solo con error HTTP** | Solo una respuesta HTTP ≥ 400 (que no se factura) anula la reserva. Un 200 ilegible o un corte de red dejan la reserva como **gasto comprometido** |
| **Llamadas inciertas** | Una llamada que quedó en vuelo no se repite sin `--reintentar-inciertas` o sin conciliarla (`libro.mjs resolver`). Su reserva sigue contando aunque se repita |
| **Caché atada al libro** | Las respuestas pagadas se guardan con modo, etapa, génesis del libro, id de la reserva y costo. Solo se reutilizan si el libro actual registra ese pago; si no coinciden o el archivo está dañado, se detiene |
| **Bloqueo exclusivo** | Una sola ejecución por modo (`datos/<modo>/bloqueo`). Todos los comandos que escriben en el libro lo toman. El bloqueo de un proceso muerto se recupera y se conserva como evidencia |
| **Detención** | HTTP 400, 401, 403, 404, 413 y 422 detienen todo, sin reintentos. Los errores inesperados también detienen; nunca se guardan como resultado de calidad |
| **Reintentos** | Solo ante 408, 409, 429, 5xx o fallo de conexión, con el **mismo** modelo y hasta 3 intentos. Los rechazos por seguridad no se reintentan |

**Límite conocido.** La cadena de hashes no usa una clave secreta: protege contra accidentes y errores, no contra alguien que recalcule el diario y las dos anclas a propósito. La protección definitiva es un **límite de gasto en la consola de Anthropic** para la clave que se use. Configúralo antes de la primera llamada real.

---

## Archivos

| Archivo | Función |
|---|---|
| `libro.mjs` | Libro de gasto, anclas, bloqueo y comandos de administración |
| `nucleo.mjs` | Puerta de gasto real, cliente del SDK, reservas, caché, reintentos, validadores, precios, esquemas e instrucciones de los agentes |
| `rutas.mjs` | Ruta escalonada, ruta de referencia, ronda 2 y evaluador ciego |
| `ejecutar.mjs` | Ejecuta los casos (`--sustituir=rol:modelo:nivel` prueba un rol con otro modelo) |
| `informe.mjs` | `informe.md`, `revision-ciega.md` y, aparte, `clave-revision.json` |
| `casos.json` / `casos.mjs` | Los 10 casos con sus prompts base, producidos por el generador real |
| `generar-casos.mjs` | Regenera `casos.json` con Playwright contra la app en marcha |
| `simulador.mjs` | API simulada por escenarios (costo 0) |
| `verificar-casos.mjs` | Validación de los 10 casos |
| `probar-simulacion.mjs` | 24 comprobaciones de los caminos de los agentes |
| `probar-protecciones.mjs` | 54 comprobaciones adversariales de las protecciones de gasto (red real bloqueada) |
| `ejemplo-simulado/` | Ejemplo de salida **simulada** |
| `datos/simulado/` | Se crea al simular. Ignorado por git |
| `datos/real/` | Se crea al iniciar el libro real. **Se versiona. No lo borres** |

## Los 10 casos

| Caso | Categoría | IA destino | Dificultad | Foco |
|---|---|---|---|---|
| P1-codigo-backend | Código: API REST (FastAPI, JWT, PostgreSQL) | GitHub Copilot | alta | programación |
| P2-codigo-script | Código: script de calificaciones | ChatGPT | media | programación |
| P3-documento-tesis | Documento: tesis de maestría, marco teórico, APA | Claude | alta | académico |
| P4-documento-reporte | Documento: reporte de Incoterms, APA | Gemini | media | académico |
| P5-general-foda | General: análisis FODA | Perplexity | media | análisis |
| P6-excel-presupuesto | Excel: presupuesto estudiantil | Copilot | baja | análisis |
| P7-texto-academico | Texto: ensayo argumentativo + humanizar | ChatGPT | alta | académico / complejo |
| P8-imagen-retrato | Imagen: retrato de graduación, persona real | Midjourney | media | creativo |
| P9-video | Video: laboratorio de química | Kling AI | media | creativo |
| P10-canva-post | Canva: post de taller | Canva AI | baja | creativo |

Las instrucciones de humanización (P7) y la protección facial (P8) son **bloques protegidos**. Los agentes solo ven un marcador, y el texto original se reinserta al final.

---

## 1. Pruebas simuladas (sin API, sin costo)

Desde la raíz del repositorio, con `npm ci` hecho:

```bash
T=tools/pruebas-multiagente

node $T/verificar-casos.mjs          # 10 casos válidos
node $T/probar-simulacion.mjs        # 24 comprobaciones de los agentes
node $T/probar-protecciones.mjs      # 54 comprobaciones de las protecciones de gasto

node $T/ejecutar.mjs --modo=simulado
node $T/ejecutar.mjs --modo=simulado --sustituir=critico:sonnet:low --casos=P6-excel-presupuesto,P10-canva-post
node $T/informe.mjs  --modo=simulado
node $T/informe.mjs  --modo=simulado --sustitucion=critico-sonnet

node $T/libro.mjs estado --modo=simulado
node $T/libro.mjs reiniciar-simulado --modo=simulado
```

Escenarios del simulador (`SIM_ESCENARIO`, y `SIM_ROL` para el rol afectado):
- **Flujo:** `objeciones` (predeterminado), `aprobar`, `escalar`.
- **Errores recuperables:** `transitorio`, `red`, `max_tokens`, `json_invalido`.
- **Errores persistentes o definitivos:** `red_persistente`, `max_tokens_persistente`, `json_invalido_persistente`, `rechazo`, `http400`, `http401`, `http403`.
- **Casos límite de gasto:** `cuerpo_ilegible`, `sobrecosto`.

`SIM_LATENCIA_MS` emula la latencia.

Las cifras simuladas **no miden calidad ni costo reales**.

## 2. Pruebas reales (cuando se apruebe la etapa)

**Presupuesto autorizado: US$ 12,60 como máximo** (límite operativo US$ 12,22). Costo esperado de la etapa: ≈ US$ 1,5–3.

### Antes de empezar
1. En la consola de Anthropic, crea una clave solo para estas pruebas y ponle un **límite de gasto** de US$ 12,60 o menos.
2. Configura el acceso, sin escribirlo nunca en el repositorio:
   - con la variable `ANTHROPIC_API_KEY`; o
   - con un secreto de red del entorno para `api.anthropic.com`, usando `--acceso-por-proxy`.
3. En entornos con proxy de salida, define `NODE_USE_ENV_PROXY=1`.

### Pasos
```bash
T=tools/pruebas-multiagente

# 1. Iniciar el libro real (una sola vez; nunca se reinicia). Declara el gasto que ya marca la consola para esa clave.
node $T/libro.mjs iniciar --modo=real --etapa=M1 --presupuesto=12.60 --gasto-consola-previo=0.00
git add $T/datos/real && git commit -m "Inicia el libro real M1" && git push

# 2. Prueba de humo con 1 caso (≈ US$ 0,03). Pide escribir la frase con su código, p. ej.:
#    AUTORIZO M1 HASTA US$ 12.60 CODIGO 3F9A1C
NODE_USE_ENV_PROXY=1 node $T/ejecutar.mjs --modo=real --casos=P6-excel-presupuesto [--acceso-por-proxy]
git add $T/datos/real && git commit -m "Libro M1: prueba de humo" && git push

# 3. Etapa completa (los casos terminados se omiten y las respuestas pagadas se reutilizan)
NODE_USE_ENV_PROXY=1 node $T/ejecutar.mjs --modo=real [--acceso-por-proxy]
git add $T/datos/real && git commit -m "Libro M1: etapa completa" && git push

# 4. Informe y revisión ciega (completa la ficha ANTES de abrir la clave)
node $T/informe.mjs --modo=real
```

En una sesión sin terminal interactiva, la frase va en `CONFIRMACION_GASTO_REAL`, definida **solo para esa ejecución**. El código cambia con cada evento del libro, así que hay que consultarlo de nuevo cada vez: el mensaje de error lo muestra.

### Si algo se interrumpe o se detiene

| Situación | Código | Qué hacer |
|---|---|---|
| Argumentos o carpetas no válidos | 2 | Revisar el comando |
| Libro no válido, caché dañada o `datos/real/` sin commit | 3 | No continuar. Leer el mensaje. Si fue un corte a mitad de escritura: `node $T/libro.mjs reparar --modo=real` |
| Ejecución en curso | 4 | Esperar. Si el proceso ya no existe, el siguiente arranque recupera el bloqueo |
| Sin acceso o sin confirmación válida | 5 | No se gastó nada |
| Fallo técnico en un caso | 6 | No se guardó. Al relanzar, las llamadas pagadas se reutilizan |
| Presupuesto agotado | 7 | Fin de la etapa. Ampliarlo exige una nueva autorización |
| HTTP 4xx definitivo, red bloqueada o sobrecosto | 8 | Revisar credenciales, permisos o la estimación |
| Llamada incierta | 9 | Revisar el uso en la consola y conciliar con `node $T/libro.mjs resolver --modo=real --id=<reserva> --costo=<US$>`, o relanzar con `--reintentar-inciertas` (la reserva incierta sigue contando) |
| Informe con modos o etapas mezclados | 10 | Hay un resultado ajeno en la carpeta |

`node $T/libro.mjs estado --modo=real` muestra en todo momento el presupuesto, lo gastado, lo comprometido, lo disponible y las reservas pendientes.

### Criterios de aceptación (documento 14.5)
1. La media de la escalonada es ≥ 95 % de la referencia.
2. Ningún caso de la escalonada queda por debajo del prompt base.
3. No queda ninguna objeción bloqueante sin resolver.
4. Tu preferencia en la revisión ciega no es peor que la referencia en ≥ 6 de 8 casos.

El modelo más caro no se presume mejor. Dos jueces (Opus 5.5 y Sonnet 5.5) evalúan a ciegas, y el informe muestra si un juez prefiere a su propio modelo.

### Fuera de esta etapa
- Modo Profundo.
- Fable 5.2: requiere confirmar la retención de datos y CMEK.
- Opus 5.6 y Sonnet 5.6, publicados después de la decisión D2: se pueden comparar en una etapa posterior.
- Cualquier gasto por encima de US$ 12,60.
