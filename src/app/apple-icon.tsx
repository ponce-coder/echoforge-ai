import { ImageResponse } from "next/og";
import { fuenteMarca, opcionesFuente } from "@/lib/fuente-og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Ícono para la pantalla de inicio de iPhone y iPad. */
export default async function AppleIcon() {
  const fuente = await fuenteMarca();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 36,
          background: "linear-gradient(135deg, #22d3ee, #a78bfa 55%, #f0abfc)",
          color: "#080812",
          fontFamily: "Space Grotesk",
          fontSize: 92,
          fontWeight: 800,
          letterSpacing: -5,
        }}
      >
        EF
      </div>
    ),
    { ...size, fonts: opcionesFuente(fuente) },
  );
}
