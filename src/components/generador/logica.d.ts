export function montarGenerador(opciones?: {
  categoriaInicial?: string | null;
  alCambiarCategoria?: (categoria: string | null) => void;
}): () => void;
