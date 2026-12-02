import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Ambiente } from "../estilo";
import { azar, progreso, suave } from "../util";

// Ciudad vista desde arriba: manzanas llenas de casitas de colores, árboles redondos y calles de tierra.
// opciones:
//   tam (lado del barrio, 70), manzana (12), semilla
//   zonas: { t0, t1, color?, centro?: [x,z] }  → las calles se van poniendo rojas (zona de pandillas) desde el centro
//   resaltar: { en: [x,z], radio?: 4, color?, t0? } → anillo que marca un lugar (el mercado) con puestos de colores
//   asfalto: true → calles grises en vez de tierra
const TECHOS = ["#cfc3b0", "#a9a6a0", "#d9835f", "#76a8cc", "#e6c86e", "#93c48c", "#dcd6ca", "#b86a4e", "#9eabb8", "#e6a3b4", "#5f95b6", "#c4c0b6", "#efe7d8", "#8c8a86"];
const COPAS = ["#3f8f3a", "#4fa046", "#2f7a34", "#5bb04f", "#3a8a48"];
const PUESTOS = ["#e53935", "#1e88e5", "#fdd835", "#43a047", "#fb8c00", "#8e24aa", "#00acc1", "#ffffff"];

let _franja: THREE.Texture | null = null;
function texturaFranja() {
  if (_franja) return _franja;
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 8;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 8);
  _franja = new THREE.CanvasTexture(cv);
  return _franja;
}

export const Barrio: React.FC<{ a: Ambiente; o?: Record<string, any>; t: number }> = ({ a, o = {}, t }) => {
  const tam = o.tam ?? 70;
  const manzana = o.manzana ?? 12;
  const calle = 1.7;
  const lineas = useMemo(() => {
    const out: number[] = [];
    for (let v = -tam / 2; v <= tam / 2 + 0.01; v += manzana) out.push(v);
    return out;
  }, [tam, manzana]);

  const datos = useMemo(() => {
    const r = azar(o.semilla ?? 9);
    const casas: { x: number; z: number; w: number; d: number; h: number; color: string; rot: number }[] = [];
    const arboles: { x: number; z: number; s: number; color: string }[] = [];
    const res = o.resaltar;
    for (let i = 0; i < lineas.length - 1; i++)
      for (let j = 0; j < lineas.length - 1; j++) {
        const x0 = lineas[i] + calle / 2 + 0.15, x1 = lineas[i + 1] - calle / 2 - 0.15;
        const z0 = lineas[j] + calle / 2 + 0.15, z1 = lineas[j + 1] - calle / 2 - 0.15;
        const paso = 1.75;
        for (let x = x0 + paso / 2; x < x1; x += paso)
          for (let z = z0 + paso / 2; z < z1; z += paso) {
            if (res && Math.hypot(x - res.en[0], z - res.en[1]) < (res.radio ?? 4) * 1.05) continue; // ahí va el mercado
            const q = r();
            if (q < 0.17) arboles.push({ x: x + (r() - 0.5) * 0.8, z: z + (r() - 0.5) * 0.8, s: 0.55 + r() * 0.5, color: COPAS[Math.floor(r() * COPAS.length)] });
            else if (q < 0.95)
              casas.push({ x: x + (r() - 0.5) * 0.3, z: z + (r() - 0.5) * 0.3, w: 1.05 + r() * 0.55, d: 1.05 + r() * 0.55, h: 0.45 + r() * (r() < 0.12 ? 2.4 : 0.8), color: TECHOS[Math.floor(r() * TECHOS.length)], rot: (r() - 0.5) * 0.12 });
          }
      }
    // árboles también a la orilla de algunas calles
    for (const v of lineas)
      for (let u = -tam / 2; u < tam / 2; u += 3.3) if (r() < 0.18) arboles.push({ x: v + calle * 0.62, z: u, s: 0.5 + r() * 0.35, color: COPAS[Math.floor(r() * COPAS.length)] });
    const puestos: { x: number; z: number; color: string }[] = [];
    if (res) {
      const rad = res.radio ?? 4;
      for (let x = -rad; x <= rad; x += 0.75)
        for (let z = -rad * 1.4; z <= rad * 1.4; z += 1.05) {
          if ((x / rad) ** 2 + (z / (rad * 1.4)) ** 2 > 0.8) continue;
          puestos.push({ x: res.en[0] + x, z: res.en[1] + z, color: PUESTOS[Math.floor(r() * PUESTOS.length)] });
        }
    }
    return { casas, arboles, puestos };
  }, [lineas, o.semilla, o.resaltar, tam]);

  const refC = useRef<THREE.InstancedMesh>(null), refA = useRef<THREE.InstancedMesh>(null), refP = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color(), e = new THREE.Euler();
    datos.casas.forEach((c, i) => {
      q.setFromEuler(e.set(0, c.rot, 0));
      m.compose(v.set(c.x, c.h / 2, c.z), q, s.set(c.w, c.h, c.d));
      refC.current?.setMatrixAt(i, m);
      refC.current?.setColorAt(i, col.set(c.color));
    });
    datos.arboles.forEach((c, i) => {
      q.identity();
      m.compose(v.set(c.x, 0.55 + c.s * 0.6, c.z), q, s.set(c.s, c.s * 0.9, c.s));
      refA.current?.setMatrixAt(i, m);
      refA.current?.setColorAt(i, col.set(c.color));
    });
    datos.puestos.forEach((c, i) => {
      q.identity();
      m.compose(v.set(c.x, 0.45, c.z), q, s.set(0.62, 0.1, 0.9));
      refP.current?.setMatrixAt(i, m);
      refP.current?.setColorAt(i, col.set(c.color));
    });
    for (const rr of [refC, refA, refP])
      if (rr.current) {
        rr.current.instanceMatrix.needsUpdate = true;
        if (rr.current.instanceColor) rr.current.instanceColor.needsUpdate = true;
      }
  }, [datos]);

  // tramos de calle (para pintarlos de rojo uno por uno)
  const tramos = useMemo(() => {
    const out: { x: number; z: number; largo: number; vertical: boolean }[] = [];
    for (const v of lineas)
      for (let k = 0; k < lineas.length - 1; k++) {
        const c = (lineas[k] + lineas[k + 1]) / 2;
        out.push({ x: v, z: c, largo: manzana, vertical: true });
        out.push({ x: c, z: v, largo: manzana, vertical: false });
      }
    return out;
  }, [lineas, manzana]);

  const zonas = o.zonas;
  const centro = zonas?.centro ?? [0, 0];
  const maxD = Math.hypot(tam / 2, tam / 2);
  const colorCalle = o.asfalto ? "#6e6d72" : "#b9a689";
  const res = o.resaltar;
  const kRes = res ? suave(progreso(t, res.t0 ?? -99, (res.t0 ?? -99) + 0.6)) : 0;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
        <planeGeometry args={[tam * 4, tam * 4]} />
        <meshStandardMaterial color={o.colorPiso ?? "#9c8b70"} roughness={1} />
      </mesh>
      {lineas.map((v) => (
        <group key={v}>
          <mesh rotation-x={-Math.PI / 2} position={[v, 0.0, 0]}>
            <planeGeometry args={[calle, tam + calle]} />
            <meshStandardMaterial color={colorCalle} roughness={1} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, v]}>
            <planeGeometry args={[tam + calle, calle]} />
            <meshStandardMaterial color={colorCalle} roughness={1} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={refC} args={[undefined, undefined, Math.max(1, datos.casas.length)]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refA} args={[undefined, undefined, Math.max(1, datos.arboles.length)]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      {datos.puestos.length ? (
        <instancedMesh ref={refP} args={[undefined, undefined, datos.puestos.length]} frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.7} />
        </instancedMesh>
      ) : null}
      {/* calles en rojo: zona de pandillas que se expande desde el centro */}
      {zonas
        ? tramos.map((tr, i) => {
            const d = Math.hypot(tr.x - centro[0], tr.z - centro[1]) / maxD;
            const k = suave(progreso(t, zonas.t0 + d * (zonas.t1 - zonas.t0), zonas.t0 + d * (zonas.t1 - zonas.t0) + 0.5));
            if (k <= 0.001) return null;
            const col = zonas.color ?? "#ff2a1f";
            return (
              <group key={i} position={[tr.x, 0.03, tr.z]} rotation-y={tr.vertical ? 0 : Math.PI / 2}>
                <mesh rotation-x={-Math.PI / 2}>
                  <planeGeometry args={[calle * 1.05, tr.largo + calle]} />
                  <meshBasicMaterial color={col} transparent opacity={0.95 * k} toneMapped={false} depthWrite={false} />
                </mesh>
                <mesh rotation-x={-Math.PI / 2} position-y={0.6}>
                  <planeGeometry args={[calle * 3.2, tr.largo + calle]} />
                  <meshBasicMaterial map={texturaFranja()} color={col} transparent opacity={0.28 * k} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
                </mesh>
              </group>
            );
          })
        : null}
      {res && kRes > 0.001 ? (
        <group position={[res.en[0], 1.0, res.en[1]]} scale={[(res.radio ?? 4) * kRes, 1, (res.radio ?? 4) * 1.4 * kRes]}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.97, 1.07, 64]} />
            <meshBasicMaterial color={res.color ?? "#ff3b2f"} toneMapped={false} side={THREE.DoubleSide} transparent opacity={0.95} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.85, 1.25, 64]} />
            <meshBasicMaterial color={res.color ?? "#ff3b2f"} toneMapped={false} side={THREE.DoubleSide} transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};
