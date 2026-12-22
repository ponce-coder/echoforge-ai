# EchoForge AI

Generador de prompts para cualquier IA, by Ponce Zaragoza (inspired by XA). Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4 y TypeScript.

## Rutas

| Ruta | Contenido |
|---|---|
| `/` | Página de inicio. Las tarjetas de categoría abren el generador con `?cat=` |
| `/generador` | Generador Promptcraft v2.1: 8 categorías, +30 IAs, lector de PDF, humanizar, historial en el navegador |
| `/precios` | Plan Gratis (disponible) y planes Estudiante y Plus (próximamente) |
| `/login`, `/register` | Cuentas próximamente, con lista de espera |

## Desarrollo

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build
```

## Estructura

- `src/app/`: páginas.
- `src/components/`: barra de navegación, marco de página, lista de espera y pantalla de cuentas.
- `src/components/generador/`: integración del generador.
  - `marcado.ts`, `logica.js` y `promptcraft.css` se **generan** desde `referencia/promptcraft-2.html` con `node scripts/convertir-promptcraft.mjs referencia/promptcraft-2.html src/components/generador`. Para cambiar el generador, edita la referencia o el script y vuelve a generar.
  - `Generador.tsx` monta el generador y sincroniza la categoría con la URL.
- `referencia/promptcraft-2.html`: versión original de Promptcraft v2.1 (no se modifica).
- `docs/arquitectura-multiagente.md`: diseño del sistema de agentes (todavía no implementado en la app).
- `tools/pruebas-multiagente/`: banco de pruebas de los agentes. No forma parte de la app.

## Notas

- El modo **Agentes de IA** aparece en el generador como "Próximamente" y no hace llamadas a ninguna API.
- El historial y los favoritos se guardan en `localStorage` (clave `echoforge-ai_favoritos`).
- pdf.js (`pdfjs-dist`) se sirve desde la propia app y se carga solo al leer un PDF. El texto se extrae en el navegador.
- La lista de espera envía el correo a Formspree, el mismo formulario que usaba Promptcraft.
