// Paleta, ambientes y medidas del estilo «ensayo visual 3D».
// Todo lo que se ve sale de aquí: si un video necesita otro color, se cambia aquí y no en cada pieza.

export const ANCHO = 1080;
export const ALTO = 1920;
export const FPS = 30;

export const LETRA = "Montserrat, 'Helvetica Neue', Arial, sans-serif";

// Zonas de la pantalla (en píxeles, para 1080x1920)
export const Y_SUBTITULO = 360; // centro de los subtítulos, arriba (19 %)
export const Y_MARCA = 1690; // centro del logo de agua, abajo (88 %)

export type Ambiente = {
  cielo: [string, string, string]; // arriba, medio, horizonte
  niebla: string;
  nieblaCerca: number;
  nieblaLejos: number;
  luz: string; // color de la luz principal (sol o luna)
  luzFuerza: number;
  luzDir: [number, number, number];
  hemiCielo: string;
  hemiSuelo: string;
  hemiFuerza: number;
  suelo: string;
  astro?: "sol" | "luna";
  astroColor?: string;
  estrellas?: boolean;
  ventanas: number; // probabilidad de ventana encendida
  nubes?: { color: string; cantidad?: number; opacidad?: number; alto?: number }; // nubes esponjosas en el cielo
  vineta?: number; // oscurecido de las orillas (0-1)
};

export const AMBIENTES: Record<string, Ambiente> = {
  atardecer: {
    cielo: ["#1a1740", "#6a2d63", "#f0874c"],
    niebla: "#4a2a4c",
    nieblaCerca: 18,
    nieblaLejos: 120,
    luz: "#ffb37a",
    luzFuerza: 1.6,
    luzDir: [0.2, 0.35, -1],
    hemiCielo: "#9a7ad8",
    hemiSuelo: "#3a2233",
    hemiFuerza: 0.85,
    suelo: "#3a2c3a",
    astro: "sol",
    astroColor: "#ffd29a",
    ventanas: 0.55,
    nubes: { color: "#ff9f8a", cantidad: 12, opacidad: 0.6, alto: 0.8 },
  },
  noche: {
    cielo: ["#050817", "#0d1736", "#2b3d72"],
    niebla: "#151f40",
    nieblaCerca: 14,
    nieblaLejos: 95,
    luz: "#a9bdff",
    luzFuerza: 1.0,
    luzDir: [-0.3, 0.6, 0.5],
    hemiCielo: "#6a80cc",
    hemiSuelo: "#2a2238",
    hemiFuerza: 1.25,
    suelo: "#232634",
    astro: "luna",
    astroColor: "#f3f1ff",
    estrellas: true,
    ventanas: 0.7,
  },
  dia: {
    cielo: ["#2a74d0", "#79b6ee", "#d6e9f4"],
    niebla: "#c9dceb",
    nieblaCerca: 30,
    nieblaLejos: 170,
    luz: "#fff3dc",
    luzFuerza: 2.2,
    luzDir: [0.5, 0.8, 0.3],
    hemiCielo: "#cfe3ff",
    hemiSuelo: "#a89a7a",
    hemiFuerza: 1.0,
    suelo: "#d9c9a3",
    ventanas: 0.0,
    nubes: { color: "#ffffff", cantidad: 14, opacidad: 0.95 },
  },
  oscuro: {
    cielo: ["#030305", "#0a080d", "#1a1312"],
    niebla: "#0b090c",
    nieblaCerca: 10,
    nieblaLejos: 70,
    luz: "#ffcf96",
    luzFuerza: 0.35,
    luzDir: [0, 0.5, -1],
    hemiCielo: "#3a2a20",
    hemiSuelo: "#0a0808",
    hemiFuerza: 0.35,
    suelo: "#120e0d",
    ventanas: 0.0,
  },
  escenario: {
    cielo: ["#07060a", "#120c12", "#1d1418"],
    niebla: "#120c10",
    nieblaCerca: 25,
    nieblaLejos: 90,
    luz: "#ffd9a8",
    luzFuerza: 0.4,
    luzDir: [0, 1, 0.4],
    hemiCielo: "#4a3030",
    hemiSuelo: "#0c0808",
    hemiFuerza: 0.4,
    suelo: "#3a2418",
    ventanas: 0.0,
  },
  mapa: {
    cielo: ["#06102a", "#0b1d44", "#133066"],
    niebla: "#0b1d44",
    nieblaCerca: 300,
    nieblaLejos: 900,
    luz: "#ffffff",
    luzFuerza: 1.5,
    luzDir: [0.3, 1, 0.4],
    hemiCielo: "#cfe0ff",
    hemiSuelo: "#203050",
    hemiFuerza: 1.0,
    suelo: "#174a86",
    ventanas: 0,
  },
  amanecer: {
    cielo: ["#2a3f78", "#c77a8c", "#ffd3a0"],
    niebla: "#d49a90",
    nieblaCerca: 20,
    nieblaLejos: 130,
    luz: "#ffd8b0",
    luzFuerza: 1.7,
    luzDir: [-0.4, 0.3, -1],
    hemiCielo: "#b8b0e0",
    hemiSuelo: "#5a4040",
    hemiFuerza: 0.9,
    suelo: "#5a4a48",
    astro: "sol",
    astroColor: "#fff0d0",
    ventanas: 0.25,
    nubes: { color: "#ffc9b8", cantidad: 12, opacidad: 0.65 },
  },
  // desierto / polvo: todo dorado y lavado (convoyes, caminos de tierra, frontera)
  polvo: {
    cielo: ["#5f4f6a", "#c4967a", "#f3c999"],
    niebla: "#dcb48c",
    nieblaCerca: 6,
    nieblaLejos: 85,
    luz: "#ffd9a8",
    luzFuerza: 1.7,
    luzDir: [0.3, 0.3, -1],
    hemiCielo: "#f2d4b4",
    hemiSuelo: "#8a6a50",
    hemiFuerza: 1.05,
    suelo: "#c9a878",
    astro: "sol",
    astroColor: "#fff0d0",
    ventanas: 0.1,
  },
  // ocaso morado: el final de los videos de la referencia (cielo violeta arriba, naranja abajo)
  ocaso: {
    cielo: ["#2b2152", "#7b3f73", "#ff9a55"],
    niebla: "#7a4a6a",
    nieblaCerca: 22,
    nieblaLejos: 140,
    luz: "#ffad70",
    luzFuerza: 1.5,
    luzDir: [0.0, 0.25, -1],
    hemiCielo: "#a58ad8",
    hemiSuelo: "#4a2a3a",
    hemiFuerza: 0.95,
    suelo: "#4a3442",
    astro: "sol",
    astroColor: "#ffd6a0",
    ventanas: 0.6,
    nubes: { color: "#ff9d8f", cantidad: 10, opacidad: 0.55, alto: 0.7 },
  },
};

// Colores de las piezas
export const C = {
  crema: "#ffe9c2",
  blanco: "#ffffff",
  gris: "rgba(255,255,255,0.5)",
  azulResalte: "#4da3ff",
  rojo: "#e0473f",
  azul: "#3d7be0",
  verde: "#3fae6a",
  dorado: "#e8b64c",
  olivo: "#4d5a32",
  pielOscura: "#1b1a22",
  asfalto: "#2a2a30",
  linea: "#e3c04a",
  acera: "#5a5560",
  mar: "#174a86",
  tierra: "#4d7a44",
  costa: "#7fd3ff",
};

// Casas y fachadas (tonos apagados como en las ilustraciones de referencia)
export const FACHADAS = ["#a8746a", "#6d7f9a", "#9a8a5c", "#7a6a8c", "#5f8a7a", "#b08a6a", "#8a5a5a", "#6a7a5a", "#9aa0a8", "#c0a27a"];
