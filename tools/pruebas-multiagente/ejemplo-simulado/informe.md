# Informe de la etapa comparativa · modo SIMULADO · etapa simulacion

> ⚠️ **Datos simulados.** Las cifras de este informe no miden calidad ni costo reales: solo verifican que el banco funciona.

## Gasto

- Presupuesto US$ 12.6000 · límite operativo US$ 12.2220
- Gastado US$ 0.3607 · comprometido (reservas sin cerrar) US$ 0.0000
- Costo medio por caso: escalonada US$ 0.0089 · referencia US$ 0.0186 (la escalonada cuesta el 48 %)
- Los pasos reutilizados de la caché figuran con su costo original (ya pagado en una ejecución anterior).

## Criterios de aceptación

| Criterio | Resultado | ¿Cumple? |
|---|---|---|
| 1. Media escalonada ≥ 95 % de la referencia | 34.7 vs 33.4 (103.9 %) | ✅ |
| 2. Ningún caso de la escalonada por debajo del prompt base | P3-documento-tesis, P4-documento-reporte, P9-video, P10-canva-post | ❌ |
| 3. Ninguna objeción bloqueante sin resolver | ninguna | ✅ |
| 4. Tu preferencia no peor que la referencia en ≥ 6 de 8 casos | completa revision-ciega.md y compárala con clave-revision.json | pendiente |

## Sesgo de los jueces

- Juez Opus: primer lugar para referencia (Opus) en 2 casos, escalonada en 4, base en 4.
- Juez Sonnet: primer lugar para referencia en 3 casos, escalonada en 3, base en 4.
- Si el juez Opus favorece a la referencia mucho más que el juez Sonnet, puede estar prefiriendo a su propio modelo.

## Casos

| Caso | Dificultad | Escalonada | Referencia | Costo esc. | Costo ref. | Opus b/e/r | Sonnet b/e/r |
|---|---|---|---|---|---|---|---|
| P1-codigo-backend | alta | corregido | corregido | US$ 0.0158 | US$ 0.0187 | 31/34/37 | 40/42/26 |
| P2-codigo-script | media | corregido | corregido | US$ 0.0066 | US$ 0.0189 | 32/34/31 | 29/33/36 |
| P3-documento-tesis | alta | corregido | corregido | US$ 0.0186 | US$ 0.0222 | 40/37/40 | 38/37/26 |
| P4-documento-reporte | media | corregido | corregido | US$ 0.0059 | US$ 0.0168 | 39/38/35 | 34/29/30 |
| P5-general-foda | media | corregido | corregido | US$ 0.0058 | US$ 0.0163 | 35/30/27 | 35/40/38 |
| P6-excel-presupuesto | baja | corregido | corregido | US$ 0.0046 | US$ 0.0225 | 28/37/30 | 39/31/38 |
| P7-texto-academico | alta | corregido | corregido | US$ 0.0160 | US$ 0.0190 | 30/30/36 | 35/35/27 |
| P8-imagen-retrato | media | corregido | corregido | US$ 0.0063 | US$ 0.0179 | 28/38/33 | 36/29/42 |
| P9-video | media | corregido | corregido | US$ 0.0053 | US$ 0.0150 | 38/29/29 | 35/42/39 |
| P10-canva-post | baja | corregido | corregido | US$ 0.0037 | US$ 0.0189 | 31/31/29 | 39/38/39 |

Puntuaciones: suma de 5 criterios de 1 a 10 (máximo 50). b = prompt base, e = escalonada, r = referencia.
