import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Brillos } from "../mundos/base";
import { azar, mezcla, progreso, rebote, suave, texturaBrillo, texturaSombra, useTextura, V3 } from "../util";

// ---------------------------------------------------------------- muñequitos articulados (caminan, mueven los brazos, celebran)
// Cada persona son 6 piezas que se mueven por separado: tronco, cabeza, dos piernas (giran en la cadera)
// y dos brazos (giran en el hombro). Mide 1,2 de alto.

export type EstiloPersona = "civil" | "soldado" | "silueta" | "casco_azul" | "preso" | "policia" | "medico" | "luz";

const CADERA = 0.5, HOMBRO = 0.875, ANCHO_CADERA = 0.085, ANCHO_HOMBRO = 0.215;

type Piezas = { tronco: THREE.BufferGeometry; cabeza: THREE.BufferGeometry; pierna: THREE.BufferGeometry; brazo: THREE.BufferGeometry; extra: THREE.BufferGeometry | null };
const CACHE: Record<string, Piezas> = {};

// simple = menos polígonos (para multitudes de cientos o miles: se ven igual de lejos y dibujan el doble de rápido)
export function piezasPersona(estilo: EstiloPersona, simple = false): Piezas {
  const clave = estilo + (simple ? "_s" : "");
  if (CACHE[clave]) return CACHE[clave];
  const cs = simple ? 2 : 5, rs = simple ? 7 : 12;
  const torso = new THREE.CapsuleGeometry(0.155, 0.28, cs, rs);
  torso.scale(1.1, 1, 0.72);
  torso.translate(0, 0.72, 0);
  const caderas = new THREE.CapsuleGeometry(0.12, 0.08, simple ? 2 : 4, simple ? 6 : 10);
  caderas.rotateZ(Math.PI / 2);
  caderas.scale(1, 1, 0.75);
  caderas.translate(0, CADERA, 0);
  const cuello = new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8);
  cuello.translate(0, 0.98, 0);
  const tronco = mergeGeometries([torso, caderas, cuello])!;
  const cabeza = new THREE.SphereGeometry(0.112, simple ? 8 : 14, simple ? 6 : 12);
  cabeza.scale(0.94, 1.08, 1);
  cabeza.translate(0, 1.075, 0);
  const pierna = new THREE.CapsuleGeometry(0.066, 0.36, simple ? 1 : 4, simple ? 5 : 8);
  pierna.translate(0, -0.245, 0); // el giro es en la cadera
  const pie = new THREE.BoxGeometry(0.1, 0.05, 0.17);
  pie.translate(0, -0.47, 0.035);
  const piernaYPie = mergeGeometries([pierna, pie])!;
  const brazo = new THREE.CapsuleGeometry(0.05, 0.34, simple ? 1 : 4, simple ? 5 : 8);
  brazo.translate(0, -0.22, 0); // el giro es en el hombro
  let extra: THREE.BufferGeometry | null = null;
  if (estilo === "soldado" || estilo === "casco_azul" || estilo === "policia") {
    const g: THREE.BufferGeometry[] = [];
    const casco = new THREE.SphereGeometry(estilo === "casco_azul" ? 0.142 : 0.13, simple ? 8 : 14, simple ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2);
    casco.scale(1, estilo === "policia" ? 0.6 : 0.9, 1.05);
    casco.translate(0, 1.1, 0);
    g.push(casco);
    if (estilo === "policia") {
      const visera = new THREE.BoxGeometry(0.16, 0.012, 0.1);
      visera.translate(0, 1.1, 0.12);
      g.push(visera);
    }
    if (estilo !== "policia") {
      const mochila = new THREE.BoxGeometry(0.22, 0.28, 0.1);
      mochila.translate(0, 0.74, -0.16);
      g.push(mochila);
      const chaleco = new THREE.CapsuleGeometry(0.15, 0.18, cs, simple ? 6 : 10);
      chaleco.scale(1.12, 1, 0.78);
      chaleco.translate(0, 0.76, 0.005);
      g.push(chaleco);
    }
    extra = mergeGeometries(g)!;
  }
  if (estilo === "medico") {
    const cruz = new THREE.BoxGeometry(0.12, 0.04, 0.01);
    const cruz2 = new THREE.BoxGeometry(0.04, 0.12, 0.01);
    cruz.translate(0, 0.78, 0.12);
    cruz2.translate(0, 0.78, 0.12);
    extra = mergeGeometries([cruz, cruz2])!;
  }
  CACHE[clave] = { tronco, cabeza, pierna: piernaYPie, brazo, extra };
  return CACHE[clave];
}

const CAMISAS = ["#c0392b", "#2e86c1", "#f1c40f", "#27ae60", "#ecf0f1", "#8e44ad", "#e67e22", "#1abc9c", "#34495e", "#d35400", "#f5b7b1", "#5d6d7e", "#e8d5b0", "#ff7f7f"];
const PANTALONES = ["#2d3a55", "#1f1f24", "#4a4036", "#3c4f6b", "#5a5a5a", "#6b5b45", "#1c2a40"];
const PIELES = ["#3b2419", "#5a3825", "#7a4e33", "#9c6b48", "#c08a62", "#2a1a12", "#6b4128"];

const ROPA: Record<string, { camisa: string; pantalon: string; extra: string }> = {
  civil: { camisa: "#888", pantalon: "#333", extra: "#333" },
  soldado: { camisa: "#5b6a3c", pantalon: "#4f5c33", extra: "#3f4a28" },
  casco_azul: { camisa: "#5f6e42", pantalon: "#525f38", extra: "#3b82f6" },
  silueta: { camisa: "#141218", pantalon: "#100e14", extra: "#100e14" },
  preso: { camisa: "#ececec", pantalon: "#e2e2e2", extra: "#ccc" },
  policia: { camisa: "#22304f", pantalon: "#1a2440", extra: "#121a30" },
  medico: { camisa: "#e8f1f6", pantalon: "#d8e4ec", extra: "#d33" },
  luz: { camisa: "#ffe2a6", pantalon: "#ffd68c", extra: "#ffe2a6" },
};

type Formacion = "cuadricula" | "multitud" | "fila" | "circulo" | "filas";

export type MultitudProps = {
  cantidad: number;
  formacion?: Formacion;
  centro?: V3;
  ancho?: number;
  profundidad?: number;
  separacion?: number;
  desde?: V3;
  hasta?: V3;
  estilo?: EstiloPersona;
  color?: string; // camisa (o el color de la luz en estilo «luz»)
  colores?: string[];
  pantalon?: string;
  escala?: number;
  mira?: number;
  sentados?: boolean;
  aparecen?: { t0: number; t1: number; orden?: "frente" | "fondo" | "azar" | "centro" };
  caminan?: { velocidad?: number; direccion?: [number, number]; enSitio?: boolean };
  balanceo?: boolean;
  destacados?: { cantidad: number; color?: string; t0?: number; t1?: number; accion?: "brillan" | "salen" | "suben" | "caen"; hacia?: V3; semilla?: number };
  banderas?: { pais: string; cada?: number };
  animo?: number;
  sombras?: boolean;
  semilla?: number;
  t: number;
};

const E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
const MB = new THREE.Matrix4(), MP = new THREE.Matrix4(), MJ = new THREE.Matrix4();
const CERO = new THREE.Matrix4().makeScale(0, 0, 0);
function articulacion(base: THREE.Matrix4, x: number, y: number, rx: number, rz: number, salida: THREE.Matrix4) {
  E.set(rx, 0, rz);
  Q.setFromEuler(E);
  V.set(x, y, 0);
  S.set(1, 1, 1);
  MJ.compose(V, Q, S);
  return salida.multiplyMatrices(base, MJ);
}

export const Multitud: React.FC<MultitudProps> = (p) => {
  const estilo = p.estilo ?? "civil";
  const n = Math.max(1, Math.round(p.cantidad));
  const pz = piezasPersona(estilo, n > 300);
  const refs = {
    tronco: useRef<THREE.InstancedMesh>(null),
    cabeza: useRef<THREE.InstancedMesh>(null),
    pI: useRef<THREE.InstancedMesh>(null),
    pD: useRef<THREE.InstancedMesh>(null),
    bI: useRef<THREE.InstancedMesh>(null),
    bD: useRef<THREE.InstancedMesh>(null),
    extra: useRef<THREE.InstancedMesh>(null),
    sombra: useRef<THREE.InstancedMesh>(null),
    bandera: useRef<THREE.InstancedMesh>(null),
    asta: useRef<THREE.InstancedMesh>(null),
  };
  const escala = p.escala ?? 1;
  const esLuz = estilo === "luz";

  const base = useMemo(() => {
    const r = azar(p.semilla ?? 11);
    const c = p.centro ?? [0, 0, 0];
    const sep = (p.separacion ?? (p.formacion === "multitud" ? 0.62 : 0.85)) * escala;
    const out: { x: number; z: number; rot: number; fase: number; orden: number; camisa: string; pantalon: string; piel: string; alto: number }[] = [];
    const f = p.formacion ?? "cuadricula";
    const nuevo = (x: number, z: number, rot: number, orden: number) =>
      out.push({ x, z, rot, fase: r() * 6.28, orden, camisa: "", pantalon: "", piel: "", alto: 0.94 + r() * 0.12 });
    if (f === "cuadricula" || f === "filas") {
      const ancho = p.ancho ?? Math.ceil(Math.sqrt(n * 1.4)) * sep;
      const cols = Math.max(1, Math.floor(ancho / sep));
      const filasN = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const col = i % cols, fila = Math.floor(i / cols);
        const hueco = f === "filas" ? Math.floor(fila / 2) * sep * 0.8 : 0;
        nuevo(c[0] + (col - (cols - 1) / 2) * sep, c[2] - fila * sep - hueco + (filasN * sep) / 2 - sep / 2, 0, fila / Math.max(1, filasN));
      }
    } else if (f === "multitud") {
      const ancho = p.ancho ?? 20, prof = p.profundidad ?? 20;
      for (let i = 0; i < n; i++) {
        const x = c[0] + (r() - 0.5) * ancho, z = c[2] + (r() - 0.5) * prof;
        nuevo(x, z, (r() - 0.5) * 0.9, (c[2] + prof / 2 - z) / prof);
      }
    } else if (f === "fila") {
      const a = p.desde ?? [0, 0, 0], b = p.hasta ?? [0, 0, -20];
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0 : i / (n - 1);
        nuevo(mezcla(a[0], b[0], k) + (r() - 0.5) * 0.12, mezcla(a[2], b[2], k), 0, k);
      }
    } else {
      const rad = (p.ancho ?? 8) / 2;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2, rr = rad * (0.85 + r() * 0.3);
        nuevo(c[0] + Math.cos(ang) * rr, c[2] + Math.sin(ang) * rr, -ang - Math.PI / 2, r());
      }
    }
    const pal = p.colores ?? (estilo === "civil" ? CAMISAS : null);
    for (const o of out) {
      o.camisa = p.color ?? (pal ? pal[Math.floor(r() * pal.length)] : ROPA[estilo].camisa);
      o.pantalon = p.pantalon ?? (estilo === "civil" ? PANTALONES[Math.floor(r() * PANTALONES.length)] : esLuz ? o.camisa : ROPA[estilo].pantalon);
      o.piel = estilo === "silueta" ? "#15131a" : esLuz ? o.camisa : PIELES[Math.floor(r() * PIELES.length)];
      if (p.aparecen?.orden === "azar") o.orden = r();
      if (p.aparecen?.orden === "fondo") o.orden = 1 - o.orden;
      if (p.aparecen?.orden === "centro") o.orden = Math.hypot(o.x - c[0], o.z - c[2]) / Math.max(1, (p.ancho ?? 10) / 2);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, p.formacion, p.semilla, estilo, p.color, p.pantalon]);

  const destacados = useMemo(() => {
    const s = new Set<number>();
    if (!p.destacados) return s;
    const r = azar(p.destacados.semilla ?? 99);
    const quiero = Math.min(n, Math.round(p.destacados.cantidad));
    while (s.size < quiero) s.add(Math.floor(r() * n));
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, p.destacados?.cantidad, p.destacados?.semilla]);

  const t = p.t;
  // posiciones de este cuadro (las usan las piezas y los halos)
  const estado = base.map((b, i) => {
    let k = 1;
    const ap = p.aparecen;
    if (ap) {
      const ti = ap.t0 + (ap.t1 - ap.t0) * Math.min(1, b.orden);
      k = rebote(progreso(t, ti, ti + 0.35));
    }
    const cam = p.caminan;
    const vel = cam?.velocidad ?? 1.2;
    const dx = cam && !cam.enSitio ? (cam.direccion?.[0] ?? 0) * vel * t : 0;
    const dz = cam && !cam.enSitio ? (cam.direccion?.[1] ?? 1) * vel * t : 0;
    let x = b.x + dx, z = b.z + dz, y = 0, rot = b.rot + (p.mira ?? 0);
    if (cam) rot = Math.atan2(cam.direccion?.[0] ?? 0, cam.direccion?.[1] ?? 1);
    const d = p.destacados;
    const esD = destacados.has(i);
    let kd = 0, anda = !!cam;
    if (esD && d) {
      kd = suave(progreso(t, d.t0 ?? 0, d.t1 ?? (d.t0 ?? 0) + 2));
      if (d.accion === "salen" && d.hacia) {
        const kk = progreso(t, (d.t0 ?? 0) + 0.3, d.t1 ?? (d.t0 ?? 0) + 3);
        x = mezcla(x, d.hacia[0] + Math.sin(i) * 0.6, suave(kk));
        z = mezcla(z, d.hacia[2] + Math.cos(i) * 0.6, suave(kk));
        if (kk > 0 && kk < 1) {
          rot = Math.atan2(d.hacia[0] - b.x, d.hacia[2] - b.z);
          anda = true;
        }
        if (kk >= 1) k = 0;
      }
      if (d.accion === "suben") y = kd * 0.6;
    }
    return { x, y, z, rot, k, kd, esD, anda };
  });

  useLayoutEffect(() => {
    const col = new THREE.Color(), colD = new THREE.Color(p.destacados?.color ?? "#ffd36b");
    const conAnimo = (i: number) => (p.animo ? (i * 0.6180339) % 1 < p.animo : false);
    base.forEach((b, i) => {
      const s = estado[i];
      const sc = escala * b.alto * Math.max(0.0001, s.k);
      const fase = t * 7.5 + b.fase;
      const anima = conAnimo(i);
      const bote = s.anda ? Math.abs(Math.sin(fase)) * 0.045 : anima ? Math.abs(Math.sin(t * 5.5 + b.fase)) * 0.07 : 0;
      const sentado = p.sentados;
      E.set(0, s.rot, s.anda ? Math.sin(fase) * 0.03 : Math.sin(t * 1.3 + b.fase) * (p.balanceo === false ? 0 : 0.025));
      Q.setFromEuler(E);
      V.set(s.x, s.y + bote * escala + (sentado ? -0.4 * sc : 0), s.z);
      S.set(sc, sc, sc);
      MB.compose(V, Q, S);
      refs.tronco.current?.setMatrixAt(i, MB);
      refs.cabeza.current?.setMatrixAt(i, MB);
      refs.extra.current?.setMatrixAt(i, MB);
      // piernas
      const zancada = s.anda ? Math.sin(fase) * 0.55 : 0;
      const rxI = sentado ? -1.5 : zancada, rxD = sentado ? -1.5 : -zancada;
      refs.pI.current?.setMatrixAt(i, articulacion(MB, -ANCHO_CADERA, CADERA, rxI, 0, MP));
      refs.pD.current?.setMatrixAt(i, articulacion(MB, ANCHO_CADERA, CADERA, rxD, 0, MP));
      // brazos
      let aI = 0, aD = 0, zI = -0.08, zD = 0.08;
      if (s.anda) {
        aI = -Math.sin(fase) * 0.5;
        aD = Math.sin(fase) * 0.5;
      } else if (anima) {
        const ola = Math.sin(t * 6 + b.fase) * 0.25;
        zI = -2.55 - ola;
        zD = 2.55 + ola;
      } else if (sentado) {
        aI = aD = -0.7;
      } else if (p.balanceo !== false) {
        aI = Math.sin(t * 1.4 + b.fase) * 0.06;
        aD = -aI;
      }
      if (p.banderas && i % (p.banderas.cada ?? 25) === 0 && !s.anda) {
        zD = 0.25;
        aD = -1.2; // brazo que sostiene la bandera
      }
      refs.bI.current?.setMatrixAt(i, articulacion(MB, -ANCHO_HOMBRO, HOMBRO, aI, zI, MP));
      refs.bD.current?.setMatrixAt(i, articulacion(MB, ANCHO_HOMBRO, HOMBRO, aD, zD, MP));
      // sombra
      E.set(-Math.PI / 2, 0, 0);
      Q.setFromEuler(E);
      V.set(s.x, 0.015, s.z);
      S.set(sc * 1.1, sc * 1.1, sc * 1.1);
      MP.compose(V, Q, S);
      refs.sombra.current?.setMatrixAt(i, s.k > 0.01 ? MP : CERO);
      // colores
      const pint = (r: React.RefObject<THREE.InstancedMesh | null>, c: string, mezclaD = 1) => {
        col.set(c);
        if (s.esD && p.destacados) col.lerp(colD, Math.min(1, s.kd * (p.destacados.accion === "salen" ? 2 : 1)) * mezclaD);
        r.current?.setColorAt(i, col);
      };
      pint(refs.tronco, b.camisa);
      pint(refs.bI, b.camisa);
      pint(refs.bD, b.camisa);
      pint(refs.pI, b.pantalon, esLuz ? 1 : 0.5);
      pint(refs.pD, b.pantalon, esLuz ? 1 : 0.5);
      pint(refs.cabeza, b.piel, esLuz ? 1 : 0);
      pint(refs.extra, ROPA[estilo].extra, 0.4);
    });
    for (const r of Object.values(refs)) {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    }
    // banderas que cargan algunos (en la mano derecha, arriba)
    if (p.banderas && refs.bandera.current) {
      const cada = p.banderas.cada ?? 25;
      let j = 0;
      base.forEach((b, i) => {
        if (i % cada !== 0) return;
        const s = estado[i];
        const sc = escala * b.alto * Math.max(0.0001, s.k);
        const ola = Math.sin(t * 3 + b.fase) * 0.3;
        E.set(0, s.rot + ola * 0.4, 0);
        Q.setFromEuler(E);
        V.set(s.x + Math.cos(s.rot) * 0.36 * sc, 1.85 * sc, s.z - Math.sin(s.rot) * 0.36 * sc);
        S.set(sc, sc, sc);
        MP.compose(V, Q, S);
        refs.bandera.current!.setMatrixAt(j, MP);
        V.set(s.x + Math.cos(s.rot) * 0.3 * sc, 1.45 * sc, s.z - Math.sin(s.rot) * 0.3 * sc);
        const asta = MJ.compose(V, Q, S);
        refs.asta.current?.setMatrixAt(j, asta);
        j++;
      });
      refs.bandera.current.count = j;
      refs.bandera.current.instanceMatrix.needsUpdate = true;
      if (refs.asta.current) {
        refs.asta.current.count = j;
        refs.asta.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const banderaTex = useTextura(p.banderas ? `banderas/${p.banderas.pais}.svg` : null);
  const nBanderas = p.banderas ? Math.ceil(n / (p.banderas.cada ?? 25)) : 0;
  const silueta = estilo === "silueta";
  const mat = (vertexColors = false) =>
    esLuz ? (
      <meshStandardMaterial color={p.color ?? "#ffd99a"} emissive={p.color ?? "#ffc870"} emissiveIntensity={0.8} roughness={0.5} />
    ) : (
      <meshStandardMaterial vertexColors={vertexColors} roughness={0.8} metalness={0} />
    );
  // halos de las personas de luz (se calculan en el efecto, se dibujan en el siguiente cuadro: por eso se arman aquí)
  const halosAhora = esLuz
    ? base.map((b, i) => {
        const s = estado[i];
        const sc = escala * b.alto * Math.max(0.0001, s.k);
        return { p: [s.x, s.y + 0.75 * sc, s.z] as V3, tam: 2.0 * sc, color: s.esD && p.destacados ? p.destacados.color ?? b.camisa : b.camisa, visible: s.k > 0.05 ? 1 : 0 };
      })
    : [];
  return (
    <group>
      <instancedMesh ref={refs.tronco} args={[pz.tronco, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      <instancedMesh ref={refs.cabeza} args={[pz.cabeza, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      <instancedMesh ref={refs.pI} args={[pz.pierna, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      <instancedMesh ref={refs.pD} args={[pz.pierna, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      <instancedMesh ref={refs.bI} args={[pz.brazo, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      <instancedMesh ref={refs.bD} args={[pz.brazo, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      {pz.extra ? (
        <instancedMesh ref={refs.extra} args={[pz.extra, undefined, n]} frustumCulled={false}>{mat()}</instancedMesh>
      ) : null}
      {p.sombras !== false && !silueta && !esLuz ? (
        <instancedMesh ref={refs.sombra} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={1}>
          <planeGeometry args={[0.6, 0.6]} />
          <meshBasicMaterial map={texturaSombra()} transparent depthWrite={false} />
        </instancedMesh>
      ) : null}
      {esLuz ? <BrillosVivos puntos={halosAhora} /> : null}
      {p.banderas && banderaTex ? (
        <>
          <instancedMesh ref={refs.bandera} args={[undefined, undefined, nBanderas]} frustumCulled={false}>
            <planeGeometry args={[0.8, 0.53]} />
            <meshStandardMaterial key={banderaTex.uuid} map={banderaTex} side={THREE.DoubleSide} roughness={0.8} />
          </instancedMesh>
          <instancedMesh ref={refs.asta} args={[undefined, undefined, nBanderas]} frustumCulled={false}>
            <cylinderGeometry args={[0.015, 0.015, 0.95, 5]} />
            <meshStandardMaterial color="#d8d0c0" />
          </instancedMesh>
        </>
      ) : null}
    </group>
  );
};

const BrillosVivos: React.FC<{ puntos: { p: V3; tam: number; color: string; visible: number }[] }> = ({ puntos }) => {
  // pocos: sprites (no tienen tope de tamaño); muchos: puntos
  if (puntos.length > 60) return <Brillos puntos={puntos} />;
  return (
    <group>
      {puntos.map((q, i) =>
        q.visible ? (
          <sprite key={i} position={q.p} scale={[q.tam, q.tam * 1.35, 1]}>
            <spriteMaterial map={texturaBrillo()} color={q.color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ) : null,
      )}
    </group>
  );
};
