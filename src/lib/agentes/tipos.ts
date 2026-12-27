// Tipos del Modo Inteligente / Modo Profundo (agentes de IA).
export type Modo = "inteligente" | "profundo";
export type Rol = "constructor" | "critico" | "corrector" | "verificador";

export type Entrada = {
  /** Prompt base que generó la plantilla del generador gratuito. */
  prompt: string;
  /** Categoría del generador (texto, imagenes, codigo…). */
  categoria: string;
  /** IA destino elegida (ChatGPT, Claude, Midjourney…). */
  ia: string;
  modo: Modo;
};

export type Objecion = { texto: string; bloqueante: boolean };

export type Paso = { rol: Rol; ok: boolean; detalle: string };

export type Resultado = {
  estado: "aprobado" | "corregido" | "degradado";
  prompt: string;
  cambios: string[];
  objeciones: Objecion[];
  pasos: Paso[];
  simulado: boolean;
  creditos: number;
};

/** Lo que cada agente devuelve (mismas formas que los esquemas del banco de pruebas). */
export type SalidaConstructor = { prompt: string; cambios: string[] };
export type SalidaCritico = { veredicto: "aprobar" | "objeciones"; objeciones: Objecion[] };
export type SalidaVerificador = { resuelto: boolean; pendientes: string[] };

/** Un proveedor de agentes: el simulado (costo 0) o, en el futuro, el real tras aprobar la etapa M1. */
export type Proveedor = {
  simulado: boolean;
  construir(datos: string, base: string, objeciones?: Objecion[], previo?: string): Promise<SalidaConstructor>;
  critico(datos: string, base: string, propuesto: string): Promise<SalidaCritico>;
  verificador(datos: string, objeciones: Objecion[], corregido: string): Promise<SalidaVerificador>;
};
