import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";

// Azar con semilla: el mismo video siempre sale igual
export function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const suave = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const suaveMas = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const salida = (x: number) => 1 - Math.pow(1 - clamp01(x), 3); // arranca rápido y frena
export const rebote = (x: number) => {
  const t = clamp01(x);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
export const progreso = (t: number, t0: number, t1: number) => (t1 <= t0 ? (t >= t0 ? 1 : 0) : clamp01((t - t0) / (t1 - t0)));
export type V3 = [number, number, number];
export const mezclaV = (a: V3, b: V3, t: number): V3 => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];

// Números con punto de miles, como se escriben en RD y en las referencias (90.000; 1,3)
export function cifra(n: number, decimales = 0) {
  const fijo = Math.abs(n).toFixed(decimales);
  const [ent, dec] = fijo.split(".");
  const conPuntos = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (n < 0 ? "-" : "") + conPuntos + (dec ? "," + dec : "");
}

// Texturas que se cargan antes de dibujar el cuadro (Remotion espera)
const cacheTex = new Map<string, THREE.Texture>();

// Remotion dibuja el 3D solo cuando cambia el cuadro: cuando llega una textura hay que volver a dibujar
// antes de soltar la espera (si no, sale la foto sin la textura)
function useEsperaHastaPintar<T>(valor: T | null) {
  const espera = useRef<number | null>(null);
  const { advance } = useThree();
  useLayoutEffect(() => {
    if (valor && espera.current !== null) {
      const h = espera.current;
      espera.current = null;
      requestAnimationFrame(() => {
        advance(performance.now());
        requestAnimationFrame(() => continueRender(h));
      });
    }
  }, [valor, advance]);
  return espera;
}

export function useTextura(ruta: string | null | undefined) {
  const [tex, setTex] = useState<THREE.Texture | null>(ruta ? cacheTex.get(ruta) ?? null : null);
  const espera = useEsperaHastaPintar(tex);
  useEffect(() => {
    if (!ruta) return;
    if (cacheTex.has(ruta)) {
      setTex(cacheTex.get(ruta)!);
      return;
    }
    espera.current = delayRender("textura " + ruta);
    new THREE.TextureLoader().load(
      ruta.startsWith("http") || ruta.startsWith("data:") ? ruta : staticFile(ruta),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        cacheTex.set(ruta, t);
        setTex(t);
      },
      undefined,
      () => {
        console.error("no cargó la textura " + ruta);
        if (espera.current !== null) continueRender(espera.current);
        espera.current = null;
      },
    );
  }, [ruta]); // eslint-disable-line react-hooks/exhaustive-deps
  return tex;
}

// Textura dibujada con canvas (letreros, calendarios, documentos). Espera a que la letra esté cargada.
export function useLienzo(ancho: number, alto: number, dibujar: (c: CanvasRenderingContext2D) => void, deps: unknown[]) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  const espera = useEsperaHastaPintar(tex);
  useEffect(() => {
    espera.current = delayRender("lienzo");
    Promise.all([
      document.fonts.load("800 80px Montserrat"),
      document.fonts.load("700 40px Montserrat"),
      document.fonts.load("600 40px Montserrat"),
      document.fonts.load("500 40px Montserrat"),
    ])
      .catch(() => null)
      .then(() => {
        const cv = document.createElement("canvas");
        cv.width = ancho;
        cv.height = alto;
        const c = cv.getContext("2d")!;
        dibujar(c);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        setTex(t);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return tex;
}

// Textura de brillo redondo (para luces, velas, faroles)
let _brillo: THREE.Texture | null = null;
export function texturaBrillo() {
  if (_brillo) return _brillo;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.75)");
  g.addColorStop(0.45, "rgba(255,255,255,0.22)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  _brillo = new THREE.CanvasTexture(cv);
  return _brillo;
}

// Sombra suave redonda (para debajo de personas y objetos)
let _sombra: THREE.Texture | null = null;
export function texturaSombra() {
  if (_sombra) return _sombra;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  _sombra = new THREE.CanvasTexture(cv);
  return _sombra;
}

// Palabras en mayúscula sin tildes, para comparar
export const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ]/g, "");
