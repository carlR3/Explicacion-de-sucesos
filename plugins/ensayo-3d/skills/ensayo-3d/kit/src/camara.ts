import * as THREE from "three";
import type { Camara } from "./tipos";
import { mezclaV, progreso, salida, suave, V3, mezcla } from "./util";

// La cámara de cada escena es una función del tiempo: siempre igual en cada cuadro (se puede renderizar en paralelo)
export function estadoCamara(c: Camara, t: number, ini: number, fin: number) {
  if (c.pasos && c.pasos.length) {
    const p = c.pasos;
    if (t <= p[0].t) return { pos: p[0].pos, mira: p[0].mira, fov: p[0].fov ?? c.fov ?? 40 };
    for (let i = 0; i < p.length - 1; i++) {
      if (t <= p[i + 1].t) {
        const k = suave(progreso(t, p[i].t, p[i + 1].t));
        return {
          pos: mezclaV(p[i].pos, p[i + 1].pos, k),
          mira: mezclaV(p[i].mira, p[i + 1].mira, k),
          fov: mezcla(p[i].fov ?? c.fov ?? 40, p[i + 1].fov ?? c.fov ?? 40, k),
        };
      }
    }
    const u = p[p.length - 1];
    return { pos: u.pos, mira: u.mira, fov: u.fov ?? c.fov ?? 40 };
  }
  const x = progreso(t, ini, fin);
  const k = c.curva === "lineal" ? x : c.curva === "salida" ? salida(x) : suave(x) * 0.85 + x * 0.15;
  let pos = mezclaV(c.desde, c.hasta ?? c.desde, k);
  const mira = mezclaV(c.mira, c.miraHasta ?? c.mira, k);
  if (c.vaiven) {
    const a = c.vaiven;
    pos = [pos[0] + Math.sin(t * 0.7) * a, pos[1] + Math.sin(t * 0.53 + 1) * a * 0.6, pos[2]];
  }
  return { pos, mira, fov: mezcla(c.fov ?? 40, c.fovHasta ?? c.fov ?? 40, k) };
}

export function camaraThree(c: Camara, t: number, ini: number, fin: number, aspecto = 1080 / 1920) {
  const e = estadoCamara(c, t, ini, fin);
  const cam = new THREE.PerspectiveCamera(e.fov, aspecto, 0.1, 900);
  cam.position.set(...e.pos);
  cam.lookAt(new THREE.Vector3(...e.mira));
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
}

// De un punto del mundo a píxeles de la pantalla (para pegar etiquetas y cifras a las cosas)
export function aPantalla(p: V3, cam: THREE.PerspectiveCamera, ancho = 1080, alto = 1920) {
  const v = new THREE.Vector3(...p).project(cam);
  return { x: (v.x * 0.5 + 0.5) * ancho, y: (-v.y * 0.5 + 0.5) * alto, detras: v.z > 1 };
}

// Cámaras ya hechas para cada mundo (se usan si la escena no trae la suya)
export const CAMARAS: Record<string, Record<string, Camara>> = {
  calle: {
    avance: { desde: [0, 2.4, 14], hasta: [0, 2.1, 6], mira: [0, 1.6, -30], fov: 42 },
    baja: { desde: [0, 7, 14], hasta: [0, 2.2, 8], mira: [0, 1, -20], miraHasta: [0, 1.6, -30], fov: 42 },
    sube: { desde: [0, 2, 10], hasta: [0, 14, 16], mira: [0, 1, -20], miraHasta: [0, 0, -20], fov: 45 },
    lateral: { desde: [-2.5, 2.2, 10], hasta: [2.5, 2.4, 8], mira: [0, 1.5, -25], fov: 42 },
  },
  plaza: {
    avance: { desde: [0, 6, 22], hasta: [0, 5, 14], mira: [0, 2, -10], fov: 45 },
    alto: { desde: [0, 22, 26], hasta: [0, 16, 18], mira: [0, 0, -6], fov: 45 },
  },
  explanada: {
    avance: { desde: [0, 5, 16], hasta: [0, 4, 9], mira: [0, 0.5, -20], fov: 45 },
    alto: { desde: [0, 30, 30], hasta: [0, 24, 22], mira: [0, 0, -10], fov: 45 },
    ras: { desde: [0, 1.2, 10], hasta: [0, 1.4, 6], mira: [0, 1.2, -30], fov: 40 },
  },
  escenario: {
    frente: { desde: [0, 3.2, 15], hasta: [0, 3.0, 11.5], mira: [0, 2.6, 0], fov: 38 },
    cerca: { desde: [0.6, 2.8, 8.5], hasta: [0, 2.8, 6.5], mira: [0, 2.6, 0], fov: 36 },
  },
  barrio: {
    arriba: { desde: [0, 82, 9], hasta: [0, 66, 7], mira: [0, 0, 0], fov: 40 },
    oblicua: { desde: [0, 40, 40], hasta: [0, 31, 31], mira: [0, 0, -2], fov: 45 },
    baja: { desde: [-22, 13, 26], hasta: [-15, 10, 19], mira: [0, 0, 0], fov: 45 },
  },
  mapa: {
    arriba: { desde: [0, 30, 14], hasta: [0, 24, 10], mira: [0, 0, 0], fov: 40 },
  },
  mesa: {
    arriba: { desde: [0, 9, 3.2], hasta: [0, 7.6, 2.6], mira: [0, 0, 0], fov: 40 },
  },
  vacio: {
    frente: { desde: [0, 2.5, 14], hasta: [0, 2.3, 10], mira: [0, 1.8, 0], fov: 40 },
  },
};

export function camaraDe(mundo: string, nombre?: string | Camara): Camara {
  if (nombre && typeof nombre === "object") return nombre;
  const m = CAMARAS[mundo] || CAMARAS.vacio;
  return (nombre && m[nombre]) || Object.values(m)[0];
}
