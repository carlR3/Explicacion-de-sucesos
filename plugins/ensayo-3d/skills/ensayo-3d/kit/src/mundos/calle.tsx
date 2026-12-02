import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Ambiente, C, FACHADAS } from "../estilo";
import { azar, V3 } from "../util";
import { Brillos, Montanas } from "./base";
import { FACHADAS_VIVAS, Mercado } from "./mercado";

// Calle de barrio que se pierde a lo lejos: casas a los dos lados, postes con cables, faroles, montaña al fondo.
// opciones: largo, ancho, banderines (fiesta), peligro (oscura y vacía), ventanas (0-1), colmados (letreros),
// mercado (fachadas vivas, toldos rayados, puestos con frutas, telas colgadas, calle de tierra), tierra (calle sin asfaltar)
export const Calle: React.FC<{ a: Ambiente; o?: Record<string, any>; t: number }> = ({ a, o = {}, t }) => {
  const largo = o.largo ?? 90;
  const anchoCalle = o.ancho ?? 8;
  const acera = 2.2;
  const r = useMemo(() => azar(o.semilla ?? 21), [o.semilla]);
  const paleta = o.mercado || o.vivos ? FACHADAS_VIVAS : FACHADAS;
  const tierra = o.tierra ?? !!o.mercado;

  const casas = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; d: number; color: string; lado: number; techo: boolean }[] = [];
    for (const lado of [-1, 1]) {
      let z = 6;
      while (z > -largo) {
        const w = 3.2 + r() * 3.5;
        const h = 2.8 + r() * (r() < 0.3 ? 4.5 : 1.8);
        const d = 4 + r() * 3;
        out.push({ x: lado * (anchoCalle / 2 + acera + d / 2), z: z - w / 2, w, h, d, color: paleta[Math.floor(r() * paleta.length)], lado, techo: r() < 0.25 });
        z -= w + 0.08 + (r() < 0.12 ? 1.5 : 0);
      }
    }
    return out;
  }, [largo, anchoCalle, r, paleta]);

  const ventanas = useMemo(() => {
    const prob = o.ventanas ?? a.ventanas;
    const pts: { p: V3; tam: number; color?: string; fase?: number }[] = [];
    const rects: { x: number; y: number; z: number; lado: number; on: boolean }[] = [];
    const rr = azar(77);
    for (const c of casas) {
      const pisos = Math.max(1, Math.floor(c.h / 2.4));
      const cols = Math.max(1, Math.floor(c.w / 1.6));
      for (let p = 0; p < pisos; p++)
        for (let k = 0; k < cols; k++) {
          const z = c.z + c.w / 2 - (k + 0.5) * (c.w / cols);
          const y = 1.4 + p * 2.3;
          const x = c.x - c.lado * (c.d / 2 + 0.02);
          const on = rr() < prob;
          rects.push({ x, y, z, lado: c.lado, on });
          if (on && prob > 0) pts.push({ p: [x - c.lado * 0.2, y, z], tam: 1.3, color: "#ffc27a" });
        }
    }
    return { pts, rects };
  }, [casas, o.ventanas, a.ventanas]);

  const refV = useRef<THREE.InstancedMesh>(null), refVon = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    let a1 = 0, a2 = 0;
    for (const w of ventanas.rects) {
      q.setFromEuler(new THREE.Euler(0, w.lado > 0 ? -Math.PI / 2 : Math.PI / 2, 0));
      v.set(w.x, w.y, w.z);
      m.compose(v, q, s);
      if (w.on) refVon.current?.setMatrixAt(a2++, m);
      else refV.current?.setMatrixAt(a1++, m);
    }
    if (refV.current) {
      refV.current.count = a1;
      refV.current.instanceMatrix.needsUpdate = true;
    }
    if (refVon.current) {
      refVon.current.count = a2;
      refVon.current.instanceMatrix.needsUpdate = true;
    }
  }, [ventanas]);

  const postes = useMemo(() => {
    const out: { x: number; z: number }[] = [];
    for (let z = 2; z > -largo; z -= 11) out.push({ x: -(anchoCalle / 2 + 0.6), z }, { x: anchoCalle / 2 + 0.6, z: z - 5.5 });
    return out;
  }, [largo, anchoCalle]);

  const cables = useMemo(() => {
    // cables de luz colgando entre postes del mismo lado
    const lineas: THREE.BufferGeometry[] = [];
    for (const lado of [-1, 1]) {
      const ps = postes.filter((p) => Math.sign(p.x) === lado);
      for (let i = 0; i < ps.length - 1; i++) {
        const a = ps[i], b = ps[i + 1];
        for (const dy of [0, -0.35]) {
          const pts: THREE.Vector3[] = [];
          for (let k = 0; k <= 10; k++) {
            const u = k / 10;
            pts.push(new THREE.Vector3(a.x, 6.6 + dy - Math.sin(u * Math.PI) * 0.55, a.z + (b.z - a.z) * u));
          }
          lineas.push(new THREE.BufferGeometry().setFromPoints(pts));
        }
      }
    }
    return lineas;
  }, [postes]);

  const faroles = useMemo(() => {
    if (o.faroles === false) return [];
    return postes.map((p) => ({ p: [p.x - Math.sign(p.x) * 1.2, 5.6, p.z] as V3, tam: 3.2, color: a.ventanas > 0.3 ? "#ffd08a" : "#fff3d6" }));
  }, [postes, o.faroles, a.ventanas]);

  const banderines = useMemo(() => {
    if (!o.banderines) return null;
    const tri: number[] = [], col: number[] = [];
    const colores = (o.banderinesColores ?? ["#3d7be0", "#ffffff"]).map((c: string) => new THREE.Color(c));
    let k = 0;
    for (let z = 0; z > -largo * 0.7; z -= 7) {
      const x0 = -(anchoCalle / 2 + 0.6), x1 = anchoCalle / 2 + 0.6;
      for (let i = 0; i < 14; i++) {
        const u = i / 14, u2 = (i + 0.7) / 14;
        const y = 6.2 - Math.sin(u * Math.PI) * 0.8, y2 = 6.2 - Math.sin(u2 * Math.PI) * 0.8;
        const xa = x0 + (x1 - x0) * u, xb = x0 + (x1 - x0) * u2;
        tri.push(xa, y, z, xb, y2, z, (xa + xb) / 2, Math.min(y, y2) - 0.55, z);
        const c = colores[k++ % colores.length];
        for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [o.banderines, o.banderinesColores, largo, anchoCalle]);

  const bombillos = useMemo(() => {
    if (!o.banderines) return [];
    const pts: { p: V3; tam: number; color: string }[] = [];
    const cols = ["#ffd36b", "#ff8a6b", "#7fd3ff", "#b6ff8a"];
    let k = 0;
    for (let z = -3.5; z > -largo * 0.7; z -= 7)
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        pts.push({ p: [-(anchoCalle / 2 + 0.6) + (anchoCalle + 1.2) * u, 6.4 - Math.sin(u * Math.PI) * 0.9, z], tam: 0.9, color: cols[k++ % 4] });
      }
    return pts;
  }, [o.banderines, largo, anchoCalle]);

  const raya = useMemo(() => {
    const out: number[] = [];
    for (let z = 4; z > -largo; z -= 4) out.push(z);
    return out;
  }, [largo]);

  return (
    <group>
      {/* piso */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -largo / 2]}>
        <planeGeometry args={[400, largo + 300]} />
        <meshStandardMaterial color={o.colorPiso ?? a.suelo} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, -largo / 2 + 3]}>
        <planeGeometry args={[anchoCalle, largo + 10]} />
        <meshStandardMaterial color={tierra ? "#a07e5a" : C.asfalto} roughness={0.95} />
      </mesh>
      {o.mercado ? <Mercado casas={casas} anchoCalle={anchoCalle} acera={acera} t={t} /> : null}
      {tierra ? null : raya.map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.012, z]}>
          <planeGeometry args={[0.18, 1.8]} />
          <meshStandardMaterial color={C.linea} emissive={C.linea} emissiveIntensity={0.15} />
        </mesh>
      ))}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * (anchoCalle / 2 + acera / 2), 0.08, -largo / 2 + 3]}>
          <boxGeometry args={[acera, tierra ? 0.04 : 0.16, largo + 10]} />
          <meshStandardMaterial color={tierra ? "#8f6f4f" : C.acera} roughness={1} />
        </mesh>
      ))}
      {/* casas */}
      {casas.map((c, i) => (
        <group key={i}>
          <mesh position={[c.x, c.h / 2, c.z]}>
            <boxGeometry args={[c.d, c.h, c.w]} />
            <meshStandardMaterial color={c.color} roughness={0.9} />
          </mesh>
          <mesh position={[c.x - c.lado * 0.05, c.h + 0.12, c.z]}>
            <boxGeometry args={[c.d + 0.3, 0.24, c.w + 0.1]} />
            <meshStandardMaterial color={new THREE.Color(c.color).multiplyScalar(0.7)} roughness={0.9} />
          </mesh>
          <mesh position={[c.x - c.lado * (c.d / 2 + 0.03), 1.0, c.z + c.w * 0.25]} rotation-y={c.lado > 0 ? -Math.PI / 2 : Math.PI / 2}>
            <planeGeometry args={[0.9, 2]} />
            <meshStandardMaterial color="#2a2020" roughness={1} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={refV} args={[undefined, undefined, ventanas.rects.length]} frustumCulled={false}>
        <planeGeometry args={[0.8, 1.0]} />
        <meshStandardMaterial color="#20242e" roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={refVon} args={[undefined, undefined, ventanas.rects.length]} frustumCulled={false}>
        <planeGeometry args={[0.8, 1.0]} />
        <meshBasicMaterial color="#ffcf8a" toneMapped={false} />
      </instancedMesh>
      {ventanas.pts.length ? <Brillos puntos={ventanas.pts} /> : null}
      {/* postes, cables y faroles */}
      {postes.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 3.6, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 7.2, 8]} />
            <meshStandardMaterial color="#3a3236" roughness={0.9} />
          </mesh>
          <mesh position={[0, 6.7, 0]}>
            <boxGeometry args={[0.1, 0.1, 1.6]} />
            <meshStandardMaterial color="#3a3236" />
          </mesh>
          {o.faroles !== false ? (
            <mesh position={[-Math.sign(p.x) * 0.6, 5.7, 0]} rotation-z={Math.sign(p.x) * 0.3}>
              <boxGeometry args={[1.3, 0.07, 0.07]} />
              <meshStandardMaterial color="#3a3236" />
            </mesh>
          ) : null}
        </group>
      ))}
      {cables.map((g, i) => (
        <primitive key={i} object={new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#16131a" }))} />
      ))}
      {faroles.length ? <Brillos puntos={faroles} /> : null}
      {banderines ? (
        <mesh geometry={banderines}>
          <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      ) : null}
      {bombillos.length ? <Brillos puntos={bombillos} tiempo={t} parpadeo={0.6} /> : null}
      <Montanas color={new THREE.Color(a.niebla).lerp(new THREE.Color(a.cielo[1]), 0.35).getStyle()} volcan={o.volcan !== false} />
    </group>
  );
};
