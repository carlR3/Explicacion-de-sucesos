import type { V3 } from "./util";

// Lo que llega al video (ya con los tiempos en segundos: sincronizar.py convierte «cuando: palabra» en segundos)

export type Palabra = { t: string; ini: number; fin: number };

export type Camara = {
  desde: V3;
  hasta?: V3;
  mira: V3;
  miraHasta?: V3;
  fov?: number;
  fovHasta?: number;
  // pasos con tiempo (segundos absolutos) para movimientos de varias partes
  pasos?: { t: number; pos: V3; mira: V3; fov?: number }[];
  curva?: "suave" | "lineal" | "salida";
  vaiven?: number; // balanceo leve de cámara en mano (0 = nada)
};

export type Elemento = {
  tipo: string;
  aparece?: number; // segundo en que entra (si no, desde el inicio de la escena)
  desaparece?: number;
  [k: string]: any;
};

export type Etiqueta = {
  texto: string;
  en?: V3; // punto del mundo 3D donde va pegada
  pantalla?: [number, number]; // o posición fija en pantalla (0-1)
  estilo?: "normal" | "rojo" | "azul" | "dorado" | "verde";
  aparece?: number;
  desaparece?: number;
  sub?: string; // segunda línea chiquita
  tam?: number;
};

export type Cifra = {
  de?: number;
  a: number;
  decimales?: number;
  prefijo?: string;
  sufijo?: string;
  unidad?: string; // texto chiquito al lado («soldados», «por asiento»)
  en?: V3;
  pantalla?: [number, number];
  t0?: number; // empieza a contar
  t1?: number; // termina de contar
  aparece?: number;
  desaparece?: number;
  estilo?: "grande" | "normal" | "azul";
};

export type Escena = {
  ini: number;
  fin: number;
  mundo: string;
  ambiente?: string;
  opciones?: Record<string, any>; // opciones del mundo (largo de la calle, banderines, etc.)
  camara?: Camara;
  elementos?: Elemento[];
  etiquetas?: Etiqueta[];
  cifras?: Cifra[];
  nota?: string; // qué metáfora es (solo para revisar)
};

export type Marca = { logo?: string; nombre?: string; lema?: string; aguaOpacidad?: number };

export type Guion = {
  voz?: string | null;
  palabras: Palabra[];
  claves?: string[];
  escenas: Escena[];
  marca?: Marca;
  duracionVoz: number;
  cierre?: number; // segundos de la placa final (sin marca: la última escena se queda ese rato)
  subtitulos?: "caja" | "karaoke"; // caja oscura con claves en cian (por defecto) o karaoke con selección azul
};
