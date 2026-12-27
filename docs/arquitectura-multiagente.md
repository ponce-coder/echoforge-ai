# Arquitectura multiagente · EchoForge AI

**Versión 1.4 · 2026-12-22**

> **Nota de reconstrucción.** La versión 1.3 de este documento nunca se subió al repositorio y se perdió al cambiar de contenedor. Esta versión la reconstruye a partir de las decisiones aprobadas durante el proyecto y añade el estado actual. Si encuentras algo que no coincide con lo que aprobaste, prevalece tu decisión: corrígelo aquí.

---

## 0. Estado

| Parte | Estado |
|---|---|
| Generador de prompts (plantillas, sin IA) | **En producción** en `/generador`. Gratis |
| Banco de pruebas (`tools/pruebas-multiagente/`) | Verificado en simulación, con las correcciones de la segunda auditoría |
| Fase 2 en la app | **Base lista en modo simulado** (2026-12-27): `/api/agentes`, panel «Mejorar con agentes», cuentas con Clerk y pagos con Stripe, activables con claves. Ver `docs/fase-2-cuentas-y-pagos.md` |
| Proveedor real en la app (`src/lib/agentes/real.ts`) | **Programado y probado con respuestas simuladas** (2026-12-27). Apagado hasta M1: se enciende con `AGENTES_MODO=real` y `ANTHROPIC_API_KEY` |
| Etapa de pruebas reales M1 | **No iniciada.** Requiere tu aprobación expresa, acceso a la API y un límite de gasto en la consola |
| Gasto real acumulado | **US$ 0,00** |

## 1. Objetivo

El modo Agentes mejora el prompt que genera la plantilla. Varios agentes de IA lo analizan, lo critican y lo corrigen, y entregan un prompt mejor que el manual. Tiene que hacerlo con un costo compatible con planes estudiantiles en pesos mexicanos.

## 2. Decisiones aprobadas

| # | Decisión |
|---|---|
| **D1** | Acceso al modo Agentes solo por invitación durante el lanzamiento |
| **D2** | **Opus 5.5** es el modelo de referencia inicial. Fable 5.2 se usará solo para comparar, y antes hay que confirmar P7 y P8: retención de datos de 30 días y salidas estructuradas sin CMEK. Los modelos son configurables |
| **D3** | El Humanizador hace el texto más natural **sin** objetivo de evadir detectores. Las instrucciones de humanización del usuario viajan como **bloque protegido**: ningún agente las reescribe |
| **D4** | Los reintentos solo se hacen ante errores transitorios, con el **mismo** modelo. Un rechazo por seguridad no se reintenta ni se reenvía a otro modelo, y no se usan `fallbacks` del servidor |
| Límites | Modo Inteligente: US$ 1,20 por ejecución. Modo Profundo: US$ 3,00 por ejecución. US$ 10 por día en total. Los límites se aplican **antes** de llamar, reservando el peor caso |
| Arquitectura | v1.3, "Haiku primero" (sección 6) |
| Planes | Gratis, Estudiante (40 créditos) y Plus (80 créditos), en MXN (sección 10) |
| Pruebas | Etapa comparativa autorizada hasta **US$ 12,60 como máximo**, sin excepciones. Los US$ 70 de crédito no se gastan de golpe: se avanza por etapas |

En el generador, el nivel máximo de humanización se llama **"Voz propia"** (antes "Anti-detector") y sigue siendo **gratis**. Desde el 2026-12-27 aplica D3 también a la plantilla: pide un texto natural y con voz propia, deja marcas `[COMPLETAR: …]` para las ideas del autor y prohíbe inventar datos, anécdotas o errores; ya no tiene el objetivo de evadir detectores. Es una función de plantilla, no un agente.

## 3. Modelos y precios

Precios por millón de tokens, verificados el 2026-12-22.

| Modelo | ID | Entrada / salida | Lectura de caché | Razonamiento |
|---|---|---|---|---|
| Haiku 5.5 | `claude-haiku-5-5` | US$ 0,10 / 0,50 (hasta 100 K tokens; US$ 0,50 / 2,50 por encima) | US$ 0,01 | Se puede desactivar con esfuerzo ≤ `high`. Esfuerzo predeterminado: `medium` |
| Sonnet 5.5 | `claude-sonnet-5-5` | US$ 2 / 10 | US$ 0,10 | Se apaga con `between_tools` |
| Opus 5.5 | `claude-opus-5-5` | US$ 4 / 20 | US$ 0,20 | No se puede desactivar; se controla con el esfuerzo (predeterminado: `medium`) |
| Fable 5.2 | `claude-fable-5-2` | US$ 8 / 40 | US$ 0,20 | Siempre activo. Requiere retención de 30 días; sin salidas estructuradas con CMEK |

**Novedad:** desde la decisión D2 se publicaron **Opus 5.6** y **Sonnet 5.6**, con los mismos precios que las versiones 5.5. Opus 5.6 requiere retención de 30 días. Se pueden evaluar en una etapa posterior; la etapa M1 mantiene los modelos 5.5 aprobados.

Notas técnicas:
- Las salidas estructuradas usan `output_config.format` (`json_schema`). El esfuerzo va en `output_config.effort`.
- La API `2026-10-21` rechaza `temperature`, `top_p` y `top_k`.

## 4. Agentes

Los cinco agentes de Promptcraft se reorganizan en roles con salida estructurada:

| Agente original | Rol | Qué hace |
|---|---|---|
| Analizador + Especialista de IA | **Constructor** | Mejora el prompt base y lo adapta a la IA destino sin perder nada de lo pedido |
| Crítico | **Crítico** | Señala problemas reales; marca como bloqueante lo que haría fallar la tarea |
| Optimizador final | **Corrector** (ronda 2) | Resuelve las objeciones bloqueantes. Es un modelo un nivel más capaz |
| — | **Verificador** | Confirma que cada objeción bloqueante quedó resuelta |
| Humanizador | Bloque protegido (D3) | Las instrucciones de humanización y de protección facial se reinsertan literales al final |
| — | **Jueces** (solo en pruebas) | Evaluación ciega en 5 criterios, de 1 a 10 |

Si el verificador no confirma la corrección, se entrega el **prompt base**. El usuario nunca recibe algo peor que la plantilla.

## 5. Modos

- **Inteligente:** constructor + crítico, y una ronda 2 si hay objeciones bloqueantes. Cuesta 1 crédito.
- **Profundo:** más rondas y modelos más capaces en todos los roles. Cuesta 3 créditos y solo está en el plan Plus. **Fuera de la etapa M1.**

## 6. Arquitectura escalonada "Haiku primero" (v1.3)

Los modelos se eligen según la dificultad de la tarea. Si el crítico pone objeciones bloqueantes, el corrector **escala un nivel**.

| Dificultad | Constructor | Crítico | Corrector (ronda 2) | Verificador |
|---|---|---|---|---|
| Baja | Haiku · low | Haiku · low | Sonnet · low | Haiku · low |
| Media | Haiku · low | Sonnet · low | Sonnet · low | Sonnet · low |
| Alta | Sonnet · low | Opus · low | Opus · low | Opus · low |
| *Referencia (comparación)* | *Opus · medium* | *Opus · medium* | *Opus · medium* | *Opus · medium* |

La hipótesis a validar es que la ruta escalonada alcanza al menos el 95 % de la calidad de la referencia por una fracción de su costo. Si un rol concreto falla, se sustituye solo ese rol, por ejemplo un crítico con Sonnet en lugar de Haiku, y se vuelve a medir.

## 7. Límites de gasto

- Antes de cada llamada se reserva el **peor caso**: la entrada completa al precio más alto de entrada y todo `max_tokens` de salida.
- La llamada solo se hace si lo gastado más lo comprometido más esa reserva caben en el límite de la ejecución, del día y de la cuenta.
- Una reserva sin cerrar cuenta como gastada.
- Una respuesta HTTP de error (que no se factura) anula su reserva. Una respuesta ilegible o un corte de red **no** la anulan.
- Si el costo real supera la reserva, se detiene todo y se revisa la estimación.

**Tope mensual:** el límite de US$ 10 por día es una protección de la plataforma. Lo que paga cada usuario lo limitan sus créditos. El costo mensual por usuario se estima en la sección 10 y se confirmará con los datos de M1.

## 8. Errores y reintentos (D4)

| Situación | Acción |
|---|---|
| 408, 409, 429, 5xx o fallo de conexión | Hasta 3 intentos con el mismo modelo |
| 400, 401, 403, 404, 413, 422 | Se detiene, sin reintentos |
| Rechazo por seguridad | Se entrega el prompt base, sin reintentar ni cambiar de modelo |
| `max_tokens` o JSON inválido | Un reintento de formato; si persiste, se entrega el prompt base |

## 9. Seguridad y registro

- La clave de la API vive solo en el servidor. El navegador nunca llama a la API.
- Acceso al modo Agentes por invitación (D1).
- Cada ejecución registra los modelos, el uso, el costo, el estado (aprobado, corregido o degradado) y los rechazos. **No** registra el contenido del usuario más allá de lo necesario para depurar, y lo borra a los 30 días.
- Datos personales: el retrato de una persona real (caso P8) solo viaja como texto; nunca se envían fotos al modelo en esta fase.

## 10. Planes comerciales (MXN)

| Plan | Precio | Créditos al mes | Modo Profundo |
|---|---|---|---|
| Gratis | $0 | 0. Generador completo sin agentes | No |
| Estudiante | $49 al mes | 40 | No |
| Plus | $85 al mes | 80 | Sí (3 créditos) |

No se limita el plan Plus a "2 ejecuciones". Los créditos son la medida.

Para que los planes sean viables, el costo medio de una ejecución Inteligente debe quedar muy por debajo del ingreso por crédito: $49 / 40 ≈ $1,22 MXN. La ruta escalonada existe para eso.

**Pendiente:** confirmar con los costos reales de M1, junto con el tipo de cambio y las comisiones de cobro.

## 11. Experiencia del estudiante

- El modo Agentes muestra el progreso por rol y el costo en créditos antes de ejecutar.
- Si algo falla, el estudiante recibe al menos el prompt base y no pierde el crédito por fallos técnicos.

## 12. Plan de pruebas

### 12.1 Etapas
| Etapa | Contenido | Presupuesto | Estado |
|---|---|---|---|
| Simulación | Banco completo con la API simulada | US$ 0 | ✅ Hecha |
| M1 | 10 casos, escalonada vs referencia, 2 jueces ciegos, revisión humana | Hasta US$ 12,60 (se espera ≈ US$ 1,5–3) | ⏸ Espera tu aprobación |
| M2 | Sustitución de roles y modelos 5.6 | Por autorizar | — |
| E1 | Integración en la app | Por autorizar | — |

### 12.2 Criterios de aceptación de M1
1. La media de la escalonada es ≥ 95 % de la referencia.
2. Ningún caso de la escalonada queda por debajo del prompt base.
3. No queda ninguna objeción bloqueante sin resolver.
4. Tu preferencia en la revisión ciega no es peor que la referencia en ≥ 6 de 8 casos.

### 12.3 Estado del banco de pruebas
Banco en `tools/pruebas-multiagente/`; los detalles están en su `LEEME.md`.

**Verificado:**
- 10 casos generados con el generador real.
- 24 comprobaciones de los caminos de los agentes.
- 54 comprobaciones adversariales de las protecciones de gasto.

**Correcciones de la segunda auditoría ya aplicadas:**
- Puerta de gasto real en el núcleo, con frase de un solo uso registrada en el libro.
- Una respuesta 200 ilegible queda como gasto comprometido y no se anula.
- No se puede reiniciar el libro real: se comprueba el historial de git, se exige commit entre etapas y se declara el gasto previo de la consola.
- La caché queda atada a los pagos del libro.
- Los errores inesperados y una caché dañada detienen la ejecución.
- Los costos reutilizados aparecen en el informe.
- El ancla externa es obligatoria y el tope se comprueba al leer el libro.
- Un sobrecosto detiene la ejecución y todo comando que escribe toma el bloqueo.

**Límite conocido:** la cadena de hashes no usa secreto. Por eso, antes de M1 hay que configurar un **límite de gasto en la consola de Anthropic**.

## 13. Pendientes y decisiones abiertas

1. Aprobar el inicio de M1, configurar el acceso a la API y fijar el límite de gasto en la consola.
2. Confirmar P7 y P8 (retención y CMEK) antes de cualquier comparación con Fable 5.2.
3. Decidir si M2 incluye Opus 5.6 y Sonnet 5.6.
4. Detallar el contenido de los planes: qué incluye la nube, la sincronización y los límites de PDF.
5. Definir el proveedor de cuentas y de cobro antes de E1.
