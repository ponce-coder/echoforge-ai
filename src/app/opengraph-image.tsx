import { ImageResponse } from "next/og";
import { fuenteMarca, opcionesFuente } from "@/lib/fuente-og";

export const alt = "EchoForge AI — Generador de prompts para cualquier IA";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const categorias = ["Imágenes", "Texto", "Documentos", "Video", "Código", "Excel", "Canva", "General"];

/** Imagen que aparece al compartir el sitio en WhatsApp, redes sociales y mensajería. */
export default async function ImagenParaCompartir() {
  const fuente = await fuenteMarca();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "radial-gradient(circle at 15% 10%, #123247 0%, #080812 45%), #080812",
          color: "#f1f5f9",
          fontFamily: "Space Grotesk",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #22d3ee, #a78bfa 55%, #f0abfc)",
              color: "#080812",
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            EF
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
            <span style={{ color: "#22d3ee" }}>Echo</span>
            <span style={{ color: "#a78bfa" }}>Forge AI</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            <span>El generador de prompts</span>
            <span style={{ color: "#f0abfc" }}>para cualquier IA</span>
          </div>
          <div style={{ fontSize: 30, color: "#94a3b8" }}>Gratis · sin registro · listo para copiar en segundos</div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {categorias.map((c) => (
            <div
              key={c}
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid rgba(167,139,250,0.35)",
                background: "rgba(167,139,250,0.08)",
                color: "#cbd5e1",
                fontSize: 20,
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: opcionesFuente(fuente) },
  );
}
