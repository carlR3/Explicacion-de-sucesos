import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { azar, mezcla, progreso, rebote, suave, texturaBrillo, texturaSombra, useTextura, V3 } from "../util";

// ---------------------------------------------------------------- muñequitos (personas chiquitas, de lejos)

function pieza(g: THREE.BufferGeometry, tono: number) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3).fill(tono);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

export type EstiloPersona = "civil" | "soldado" | "silueta" | "casco_azul" | "preso" | "policia" | "medico";

const CACHE: Record<string, { cuerpo: THREE.BufferGeometry; cabeza: THREE.BufferGeometry; extra: THREE.BufferGeometry | null }> = {};

// Una persona mide 1.2 de alto. Cuerpo, cabeza y extra (casco, gorra, mochila) son tres piezas que se pintan aparte.
export function geometriaPersona(estilo: EstiloPersona, sentado = false, arriba = false) {
  const clave = estilo + (sentado ? "-s" : "") + (arriba ? "-a" : "");
  if (CACHE[clave]) return CACHE[clave];
  const partes: THREE.BufferGeometry[] = [];
  const alto = sentado ? 0.55 : 1;
  // piernas
  if (!sentado) {
    for (const x of [-0.085, 0.085]) {
      const p = new THREE.CapsuleGeometry(0.065, 0.36, 3, 6);
      p.translate(x, 0.25, 0);
      partes.push(pieza(p, 0.72));
    }
  } else {
    const p = new THREE.BoxGeometry(0.34, 0.16, 0.42);
    p.translate(0, 0.08, 0.08);
    partes.push(pieza(p, 0.72));
  }
  // torso
  const torso = new THREE.CapsuleGeometry(0.16, 0.3, 4, 8);
  torso.scale(1.08, 1, 0.72);
  torso.translate(0, sentado ? 0.36 : 0.7, 0);
  partes.push(pieza(torso, 1));
  // brazos
  for (const x of [-0.21, 0.21]) {
    const b = new THREE.CapsuleGeometry(0.05, 0.36, 3, 6);
    if (arriba) {
      b.translate(0, 0.21, 0);
      b.rotateZ(x < 0 ? 0.45 : -0.45);
      b.translate(x * 0.95, (sentado ? 0.33 : 0.66) + 0.17, 0);
    } else {
      b.rotateZ(x < 0 ? -0.08 : 0.08);
      b.translate(x, sentado ? 0.33 : 0.66, 0);
    }
    partes.push(pieza(b, 0.9));
  }
  const cuerpo = mergeGeometries(partes)!;
  const cabeza = new THREE.SphereGeometry(0.115, 12, 10);
  cabeza.translate(0, sentado ? 0.66 : 1.06, 0);
  let extra: THREE.BufferGeometry | null = null;
  if (estilo === "soldado" || estilo === "casco_azul" || estilo === "policia") {
    const casco = new THREE.SphereGeometry(estilo === "casco_azul" ? 0.15 : 0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    casco.translate(0, (sentado ? 0.66 : 1.06) + 0.015, 0);
    const piezas = [pieza(casco, 1)];
    if (estilo === "soldado") {
      const mochila = new THREE.BoxGeometry(0.26, 0.3, 0.12);
      mochila.translate(0, sentado ? 0.38 : 0.74, -0.15);
      piezas.push(pieza(mochila, 0.8));
    }
    extra = mergeGeometries(piezas)!;
  }
  void alto;
  CACHE[clave] = { cuerpo, cabeza, extra };
  return CACHE[clave];
}

const CERO = new THREE.Matrix4().makeScale(0, 0, 0);

const PALETA_CIVIL = ["#c0392b", "#2e86c1", "#f1c40f", "#27ae60", "#ecf0f1", "#8e44ad", "#e67e22", "#1abc9c", "#34495e", "#d35400", "#f5b7b1", "#5d6d7e"];
const PIELES = ["#3b2419", "#5a3825", "#7a4e33", "#9c6b48", "#c08a62", "#2a1a12"];

type Formacion = "cuadricula" | "multitud" | "fila" | "circulo" | "filas";

export type MultitudProps = {
  cantidad: number;
  formacion?: Formacion;
  centro?: V3; // centro de la formación (x, y del piso, z)
  ancho?: number;
  profundidad?: number;
  separacion?: number;
  desde?: V3; // para «fila»: de dónde a dónde
  hasta?: V3;
  estilo?: EstiloPersona;
  color?: string; // color de la ropa (si no, según el estilo)
  colores?: string[];
  escala?: number;
  mira?: number; // hacia dónde miran (radianes; 0 = hacia la cámara)
  sentados?: boolean;
  aparecen?: { t0: number; t1: number; orden?: "frente" | "fondo" | "azar" | "centro" };
  caminan?: { velocidad?: number; direccion?: [number, number] }; // marchan todos juntos
  balanceo?: boolean; // se mueven un poquito (gente viva)
  destacados?: { cantidad: number; color?: string; t0?: number; t1?: number; accion?: "brillan" | "salen" | "suben" | "caen"; hacia?: V3; semilla?: number };
  banderas?: { pais: string; cada?: number };
  animo?: number; // 0-1: parte de la gente con los brazos arriba (celebra, protesta)
  sombras?: boolean;
  semilla?: number;
  t: number; // tiempo actual (segundos)
};

export const Multitud: React.FC<MultitudProps> = (p) => {
  const estilo = p.estilo ?? "civil";
  const { cuerpo, cabeza, extra } = geometriaPersona(estilo, p.sentados);
  const cuerpoArriba = geometriaPersona(estilo, p.sentados, true).cuerpo;
  const rA = useRef<THREE.InstancedMesh>(null);
  const n = Math.max(1, Math.round(p.cantidad));
  const rC = useRef<THREE.InstancedMesh>(null), rH = useRef<THREE.InstancedMesh>(null), rE = useRef<THREE.InstancedMesh>(null);
  const rS = useRef<THREE.InstancedMesh>(null), rB = useRef<THREE.InstancedMesh>(null);
  const escala = p.escala ?? 1;

  // posiciones base (una vez)
  const base = useMemo(() => {
    const r = azar(p.semilla ?? 11);
    const c = p.centro ?? [0, 0, 0];
    const sep = (p.separacion ?? (p.formacion === "multitud" ? 0.62 : 0.85)) * escala;
    const out: { x: number; z: number; rot: number; fase: number; orden: number; color: string; piel: string }[] = [];
    const f = p.formacion ?? "cuadricula";
    if (f === "cuadricula" || f === "filas") {
      const ancho = p.ancho ?? Math.ceil(Math.sqrt(n * 1.4)) * sep;
      const cols = Math.max(1, Math.floor(ancho / sep));
      const filasN = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const col = i % cols, fila = Math.floor(i / cols);
        const hueco = f === "filas" ? Math.floor(fila / 2) * sep * 0.8 : 0;
        out.push({ x: c[0] + (col - (cols - 1) / 2) * sep, z: c[2] - fila * sep - hueco + (filasN * sep) / 2 - sep / 2, rot: 0, fase: r() * 6.28, orden: fila / Math.max(1, filasN), color: "", piel: "" });
      }
    } else if (f === "multitud") {
      const ancho = p.ancho ?? 20, prof = p.profundidad ?? 20;
      for (let i = 0; i < n; i++) {
        const x = c[0] + (r() - 0.5) * ancho, z = c[2] + (r() - 0.5) * prof;
        out.push({ x, z, rot: (r() - 0.5) * 0.8, fase: r() * 6.28, orden: (c[2] + prof / 2 - z) / prof, color: "", piel: "" });
      }
    } else if (f === "fila") {
      const a = p.desde ?? [0, 0, 0], b = p.hasta ?? [0, 0, -20];
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0 : i / (n - 1);
        out.push({ x: mezcla(a[0], b[0], k) + (r() - 0.5) * 0.15, z: mezcla(a[2], b[2], k), rot: Math.atan2(b[0] - a[0], b[2] - a[2]), fase: r() * 6.28, orden: k, color: "", piel: "" });
      }
    } else if (f === "circulo") {
      const rad = (p.ancho ?? 8) / 2;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2, rr = rad * (0.85 + r() * 0.3);
        out.push({ x: c[0] + Math.cos(ang) * rr, z: c[2] + Math.sin(ang) * rr, rot: -ang - Math.PI / 2, fase: r() * 6.28, orden: r(), color: "", piel: "" });
      }
    }
    const pal = p.colores ?? (estilo === "civil" ? PALETA_CIVIL : null);
    for (const o of out) {
      o.color = p.color ?? (pal ? pal[Math.floor(r() * pal.length)] : COLOR_ESTILO[estilo]);
      o.piel = estilo === "silueta" ? "#15131a" : PIELES[Math.floor(r() * PIELES.length)];
      if (p.aparecen?.orden === "azar") o.orden = r();
      if (p.aparecen?.orden === "fondo") o.orden = 1 - o.orden;
      if (p.aparecen?.orden === "centro") o.orden = Math.hypot(o.x - c[0], o.z - c[2]) / Math.max(1, (p.ancho ?? 10) / 2);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, p.formacion, p.semilla, estilo]);

  // quiénes son los destacados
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
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler();
    const col = new THREE.Color(), colD = new THREE.Color(p.destacados?.color ?? "#ffd36b");
    const ap = p.aparecen;
    const cam = p.caminan;
    const dx = cam ? (cam.direccion?.[0] ?? 0) * (cam.velocidad ?? 1.2) * t : 0;
    const dz = cam ? (cam.direccion?.[1] ?? 1) * (cam.velocidad ?? 1.2) * t : 0;
    const dest = p.destacados;
    base.forEach((b, i) => {
      let k = 1;
      if (ap) {
        const ti = ap.t0 + (ap.t1 - ap.t0) * Math.min(1, b.orden);
        k = rebote(progreso(t, ti, ti + 0.35));
      }
      let x = b.x + dx, z = b.z + dz, y = 0, rot = b.rot + (p.mira ?? 0);
      const esD = destacados.has(i);
      let kd = 0;
      if (esD && dest) {
        kd = suave(progreso(t, dest.t0 ?? 0, dest.t1 ?? (dest.t0 ?? 0) + 2));
        if (dest.accion === "salen" && dest.hacia) {
          const kk = progreso(t, (dest.t0 ?? 0) + 0.3, dest.t1 ?? (dest.t0 ?? 0) + 3);
          x = mezcla(x, dest.hacia[0] + Math.sin(i) * 0.6, suave(kk));
          z = mezcla(z, dest.hacia[2] + Math.cos(i) * 0.6, suave(kk));
          rot = kk > 0 && kk < 1 ? Math.atan2(dest.hacia[0] - b.x, dest.hacia[2] - b.z) : rot;
          if (kk >= 1) k = 0; // ya se fueron
        }
        if (dest.accion === "suben") y = kd * 0.6;
        if (dest.accion === "caen") {
          rot += kd * 0.0;
        }
      }
      const vivo = p.balanceo !== false;
      const anda = cam || (esD && dest?.accion === "salen" && kd > 0 && kd < 1);
      const bote = anda ? Math.abs(Math.sin(t * 7 + b.fase)) * 0.05 : vivo ? Math.sin(t * 2 + b.fase) * 0.012 : 0;
      e.set(0, rot, anda ? Math.sin(t * 7 + b.fase) * 0.05 : 0);
      q.setFromEuler(e);
      const sc = escala * Math.max(0.0001, k);
      s.set(sc, sc, sc);
      v.set(x, y + bote * escala, z);
      m.compose(v, q, s);
      const conBrazos = p.animo ? (i * 0.6180339) % 1 < p.animo : false;
      const salto = conBrazos ? Math.abs(Math.sin(t * 5 + b.fase)) * 0.06 * escala : 0;
      if (salto) {
        v.set(x, y + bote * escala + salto, z);
        m.compose(v, q, s);
      }
      rC.current?.setMatrixAt(i, conBrazos ? CERO : m);
      rA.current?.setMatrixAt(i, conBrazos ? m : CERO);
      rH.current?.setMatrixAt(i, m);
      rE.current?.setMatrixAt(i, m);
      // sombra
      s.set(sc * 1.1, sc * 1.1, sc * 1.1);
      q.setFromEuler(e.set(-Math.PI / 2, 0, 0));
      v.set(x, 0.015, z);
      m.compose(v, q, s);
      rS.current?.setMatrixAt(i, m);
      // colores
      col.set(b.color);
      if (esD && dest && dest.accion !== "salen") col.lerp(colD, kd);
      if (esD && dest && dest.accion === "salen") col.lerp(colD, Math.min(1, kd * 2));
      rC.current?.setColorAt(i, col);
      rA.current?.setColorAt(i, col);
      col.set(b.piel);
      rH.current?.setColorAt(i, col);
      col.set(estilo === "casco_azul" ? "#3b82f6" : estilo === "policia" ? "#1a2238" : "#3d4526");
      if (esD && dest && estilo !== "casco_azul") col.lerp(colD, kd * 0.6);
      rE.current?.setColorAt(i, col);
    });
    for (const r of [rC, rA, rH, rE, rS]) {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    }
    // banderas que cargan algunos
    if (p.banderas && rB.current) {
      const cada = p.banderas.cada ?? 25;
      let j = 0;
      base.forEach((b, i) => {
        if (i % cada !== 0) return;
        const ola = Math.sin(t * 3 + b.fase) * 0.25;
        e.set(0, b.rot + ola * 0.3, 0);
        q.setFromEuler(e);
        s.set(escala, escala, escala);
        v.set(b.x + dx + 0.32 * escala, 1.95 * escala, b.z + dz);
        m.compose(v, q, s);
        rB.current!.setMatrixAt(j++, m);
      });
      rB.current.count = j;
      rB.current.instanceMatrix.needsUpdate = true;
    }
  });

  const banderaTex = useTextura(p.banderas ? `banderas/${p.banderas.pais}.svg` : null);
  const nBanderas = p.banderas ? Math.ceil(n / (p.banderas.cada ?? 25)) : 0;
  const silueta = estilo === "silueta";
  return (
    <group>
      <instancedMesh ref={rC} args={[cuerpo, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
      </instancedMesh>
      {p.animo ? (
        <instancedMesh ref={rA} args={[cuerpoArriba, undefined, n]} frustumCulled={false}>
          <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
        </instancedMesh>
      ) : null}
      <instancedMesh ref={rH} args={[cabeza, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      {extra ? (
        <instancedMesh ref={rE} args={[extra, undefined, n]} frustumCulled={false}>
          <meshStandardMaterial vertexColors roughness={0.6} />
        </instancedMesh>
      ) : null}
      {p.sombras !== false && !silueta ? (
        <instancedMesh ref={rS} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={1}>
          <planeGeometry args={[0.6, 0.6]} />
          <meshBasicMaterial map={texturaSombra()} transparent depthWrite={false} />
        </instancedMesh>
      ) : null}
      {p.banderas && banderaTex ? (
        <instancedMesh ref={rB} args={[undefined, undefined, nBanderas]} frustumCulled={false}>
          <planeGeometry args={[0.78, 0.52]} />
          <meshStandardMaterial key={banderaTex ? (banderaTex as any).uuid : "sin-textura"} map={banderaTex} side={THREE.DoubleSide} roughness={0.8} />
        </instancedMesh>
      ) : null}
    </group>
  );
};

const COLOR_ESTILO: Record<string, string> = {
  civil: "#888888",
  soldado: "#55603a",
  silueta: "#141218",
  casco_azul: "#5a6b3e",
  preso: "#e8e8e8",
  policia: "#22304f",
  medico: "#e6f0f5",
};

// Material de silueta: negra con luz de contorno (como gente iluminada por detrás en un escenario)
const MATS_SIL = new Map<string, THREE.ShaderMaterial>();
export function materialSilueta(color: string, contorno: string, fuerza = 1.4) {
  const clave = color + contorno + fuerza;
  if (MATS_SIL.has(clave)) return MATS_SIL.get(clave)!;
  const m = new THREE.ShaderMaterial({
    uniforms: { base: { value: new THREE.Color(color) }, borde: { value: new THREE.Color(contorno) }, fuerza: { value: fuerza } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 base; uniform vec3 borde; uniform float fuerza; varying vec3 vN; varying vec3 vV;
      void main(){ float r = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.6); gl_FragColor = vec4(base + borde * r * fuerza, 1.0); }`,
  });
  MATS_SIL.set(clave, m);
  return m;
}

function tubo(r1: number, r2: number, largo: number) {
  const g = new THREE.CylinderGeometry(r1, r2, largo, 12);
  g.translate(0, -largo / 2, 0); // cuelga desde arriba (para rotar desde el hombro o la cadera)
  return g;
}
const G = {
  muslo: tubo(0.075, 0.058, 0.56),
  zapato: new THREE.BoxGeometry(0.1, 0.06, 0.2),
  cadera: new THREE.BoxGeometry(0.3, 0.14, 0.17),
  torso: (() => {
    const g = new THREE.CapsuleGeometry(0.16, 0.26, 6, 16);
    g.scale(1.22, 1, 0.68);
    return g;
  })(),
  hombro: new THREE.SphereGeometry(0.075, 12, 10),
  cuello: new THREE.CylinderGeometry(0.045, 0.05, 0.09, 10),
  cabeza: (() => {
    const g = new THREE.SphereGeometry(0.108, 20, 16);
    g.scale(0.92, 1.12, 1);
    return g;
  })(),
  brazo: tubo(0.05, 0.04, 0.56),
};

// Persona grande (protagonista) en silueta con luz de contorno. Sin cara: así no se imita a gente real.
export const Silueta: React.FC<{
  p: V3;
  alto?: number;
  color?: string;
  contorno?: string;
  accesorio?: "gorra" | "pelo" | "sombrero" | "casco" | "ninguno" | "moño" | "calvo" | "pelo_largo";
  pose?: "parado" | "brazos" | "señala" | "brazo_arriba" | "abierto" | "habla";
  mira?: number;
  t?: number;
}> = ({ p, alto = 2.2, color = "#0b0a0e", contorno = "#ffcf8a", accesorio = "ninguno", pose = "parado", mira = 0, t = 0 }) => {
  const k = alto / 1.34;
  const mat = materialSilueta(color, contorno);
  const habla = pose === "habla" ? Math.sin(t * 3) * 0.15 : 0;
  const brazos: Record<string, [number, number, number, number]> = {
    // [rotZ izq, rotX izq, rotZ der, rotX der]
    parado: [-0.1, 0, 0.1, 0],
    brazos: [-0.35, 0, 0.35, 0],
    señala: [-0.1, 0, 0.25, -1.45],
    brazo_arriba: [-2.7, 0, 0.1, 0],
    abierto: [-1.0, 0, 1.0, 0],
    habla: [-0.15, -0.5 + habla, 0.2, -0.3 - habla],
  };
  const [zi, xi, zd, xd] = brazos[pose] ?? brazos.parado;
  const resp = 1 + Math.sin(t * 1.6) * 0.006;
  return (
    <group position={p} rotation-y={mira} scale={[k, k * resp, k]}>
      <sprite position={[0, 0.8, -0.35]} scale={[1.3, 2.0, 1]}>
        <spriteMaterial map={texturaBrillo()} color={contorno} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {[-0.08, 0.08].map((x) => (
        <group key={x}>
          <mesh geometry={G.muslo} material={mat} position={[x, 0.62, 0]} rotation-z={x * 0.25} />
          <mesh geometry={G.zapato} material={mat} position={[x * 1.15, 0.03, 0.04]} />
        </group>
      ))}
      <mesh geometry={G.cadera} material={mat} position={[0, 0.64, 0]} />
      <mesh geometry={G.torso} material={mat} position={[0, 0.9, 0]} />
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} geometry={G.hombro} material={mat} position={[x, 1.08, 0]} />
      ))}
      <mesh geometry={G.cuello} material={mat} position={[0, 1.17, 0]} />
      <mesh geometry={G.cabeza} material={mat} position={[0, 1.28, 0]} />
      <mesh geometry={G.brazo} material={mat} position={[-0.215, 1.09, 0]} rotation={[xi, 0, zi]} />
      <mesh geometry={G.brazo} material={mat} position={[0.215, 1.09, 0]} rotation={[xd, 0, zd]} />
      {accesorio === "gorra" ? (
        <group position={[0, 1.315, 0]}>
          <mesh material={mat} scale={[1, 0.72, 1.05]}>
            <sphereGeometry args={[0.115, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={mat} position={[0, 0.0, 0.12]} rotation-x={0.08}>
            <boxGeometry args={[0.17, 0.014, 0.16]} />
          </mesh>
        </group>
      ) : null}
      {accesorio === "pelo" ? (
        <mesh material={mat} position={[0, 1.33, -0.01]} scale={[1.22, 1.0, 1.15]}>
          <icosahedronGeometry args={[0.12, 1]} />
        </mesh>
      ) : null}
      {accesorio === "pelo_largo" ? (
        <mesh material={mat} position={[0, 1.24, -0.04]} scale={[1.05, 1.6, 0.9]}>
          <sphereGeometry args={[0.12, 14, 12]} />
        </mesh>
      ) : null}
      {accesorio === "moño" ? (
        <mesh material={mat} position={[0, 1.4, -0.06]}>
          <sphereGeometry args={[0.06, 12, 10]} />
        </mesh>
      ) : null}
      {accesorio === "sombrero" ? (
        <group position={[0, 1.38, 0]}>
          <mesh material={mat}>
            <cylinderGeometry args={[0.09, 0.1, 0.12, 16]} />
          </mesh>
          <mesh material={mat} position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.012, 24]} />
          </mesh>
        </group>
      ) : null}
      {accesorio === "casco" ? (
        <mesh material={mat} position={[0, 1.32, 0]}>
          <sphereGeometry args={[0.135, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ) : null}
    </group>
  );
};

// Útil para que algo aparezca con un saltito
export function aparecer(aparece: number | undefined, t: number, dur = 0.4) {
  return aparece === undefined ? 1 : rebote(progreso(t, aparece, aparece + dur));
}
