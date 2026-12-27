import { ImageResponse } from "next/og";
import { fuenteMarca, opcionesFuente } from "@/lib/fuente-og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Ícono de la pestaña: el sello de EchoForge en el degradado de la marca. */
export default async function Icon() {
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
          borderRadius: 14,
          background: "linear-gradient(135deg, #22d3ee, #a78bfa 55%, #f0abfc)",
          color: "#080812",
          fontFamily: "Space Grotesk",
          fontSize: 34,
          fontWeight: 800,
          letterSpacing: -2,
        }}
      >
        EF
      </div>
    ),
    { ...size, fonts: opcionesFuente(fuente) },
  );
}
