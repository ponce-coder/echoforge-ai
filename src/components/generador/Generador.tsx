"use client";

import { useEffect, useRef } from "react";
import { MARCADO } from "./marcado";
import { montarGenerador } from "./logica";
import "./promptcraft.css";

const CATEGORIAS = ["imagen", "texto", "documento", "video", "codigo", "general", "excel", "canva"];

/** Generador Promptcraft v2.1 integrado: el marcado original se monta una vez y su lógica se conecta en el cliente. */
export default function Generador() {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("cat");
    return montarGenerador({
      categoriaInicial: cat && CATEGORIAS.includes(cat) ? cat : null,
      alCambiarCategoria: (nueva: string | null) => {
        const url = new URL(window.location.href);
        if (nueva) url.searchParams.set("cat", nueva);
        else url.searchParams.delete("cat");
        // Al montar, la categoría ya viene en la URL: no se toca el historial mientras Next.js termina la navegación.
        if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
      },
    });
  }, []);

  return (
    <div className="pc">
      <div className="wrapper" ref={raiz} dangerouslySetInnerHTML={{ __html: MARCADO }} />
    </div>
  );
}
