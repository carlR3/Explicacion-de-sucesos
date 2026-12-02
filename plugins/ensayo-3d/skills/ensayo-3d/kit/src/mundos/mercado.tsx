import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { azar, useLienzo } from "../util";

// Colores vivos de mercado caribeño (fachadas pintadas, toldos, telas)
export const FACHADAS_VIVAS = ["#e0627a", "#3fb3a8", "#f2c14e", "#7fc8a9", "#e98a4f", "#5b8fd9", "#c46bb0", "#f4e3c1", "#4fb6d6", "#e5735f", "#9bd16b", "#f6a5b8"];
const FRUTAS = ["#e8452c", "#f5a623", "#7cc243", "#ffd23f", "#a83279", "#f07c2b", "#5fbf3f", "#d9302c"];
const TELAS = [
  ["#c2185b", "#7b1fa2", "#ff80ab"],
  ["#1565c0", "#26c6da", "#ffffff"],
  ["#2e7d32", "#ffca28", "#d84315"],
  ["#6a1b9a", "#ec407a", "#ffd54f"],
];
const TOLDOS = [
  ["#e53935", "#ffffff"],
  ["#1e88e5", "#ffffff"],
  ["#43a047", "#fff59d"],
  ["#fb8c00", "#ffffff"],
];

type Casa = { x: number; z: number; w: number; h: number; d: number; color: string; lado: number };

function useRayas(c1: string, c2: string) {
  return useLienzo(
    128,
    64,
    (c) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? c2 : c1;
        c.fillRect(i * 16, 0, 16, 64);
      }
      // festón de abajo
      c.fillStyle = "rgba(0,0,0,0.18)";
      c.fillRect(0, 54, 128, 10);
    },
    [c1, c2],
  );
}

function useTela(cols: string[]) {
  return useLienzo(
    64,
    256,
    (c) => {
      c.fillStyle = cols[0];
      c.fillRect(0, 0, 64, 256);
      for (let y = 8; y < 256; y += 32) {
        c.fillStyle = cols[1];
        c.beginPath();
        c.moveTo(32, y);
        c.lineTo(56, y + 14);
        c.lineTo(32, y + 28);
        c.lineTo(8, y + 14);
        c.fill();
        c.fillStyle = cols[2];
        c.fillRect(28, y + 10, 8, 8);
      }
      c.fillStyle = cols[2];
      c.fillRect(0, 0, 6, 256);
      c.fillRect(58, 0, 6, 256);
    },
    [cols.join()],
  );
}

// Puestos, toldos rayados, telas colgadas y alfombras delante de cada casa de la calle
export const Mercado: React.FC<{ casas: Casa[]; anchoCalle: number; acera: number; t: number }> = ({ casas, anchoCalle, acera }) => {
  const r = useMemo(() => azar(41), []);
  const datos = useMemo(() => {
    const toldos: { x: number; z: number; w: number; lado: number; tipo: number }[] = [];
    const telas: { x: number; y: number; z: number; lado: number; tipo: number; alto: number }[] = [];
    const mesas: { x: number; z: number; w: number; lado: number }[] = [];
    const cajas: { x: number; y: number; z: number; color: string }[] = [];
    const frutas: { x: number; y: number; z: number; color: string; s: number }[] = [];
    const alfombras: { x: number; z: number; w: number; color: string }[] = [];
    for (const c of casas) {
      const frente = c.x - c.lado * (c.d / 2);
      toldos.push({ x: frente - c.lado * 0.7, z: c.z, w: c.w * 0.92, lado: c.lado, tipo: Math.floor(r() * TOLDOS.length) });
      if (r() < 0.6) telas.push({ x: frente - c.lado * 0.06, y: c.h - 0.2, z: c.z + (r() - 0.5) * c.w * 0.7, lado: c.lado, tipo: Math.floor(r() * TELAS.length), alto: Math.min(c.h - 0.6, 2.2 + r() * 2.5) });
      if (r() < 0.8) {
        const mx = c.lado * (anchoCalle / 2 + acera * 0.15);
        const w = Math.min(c.w * 0.75, 2.6);
        mesas.push({ x: mx, z: c.z, w, lado: c.lado });
        const nC = Math.max(2, Math.floor(w / 0.55));
        for (let k = 0; k < nC; k++) {
          const z = c.z - w / 2 + (k + 0.5) * (w / nC);
          const col = FRUTAS[Math.floor(r() * FRUTAS.length)];
          cajas.push({ x: mx, y: 0.86, z, color: r() < 0.5 ? "#8d6e4f" : "#3d7fc4" });
          for (let f = 0; f < 4; f++) frutas.push({ x: mx + (r() - 0.5) * 0.3, y: 1.0 + r() * 0.08, z: z + (r() - 0.5) * 0.3, color: col, s: 0.08 + r() * 0.04 });
        }
        if (r() < 0.5) alfombras.push({ x: c.lado * (anchoCalle / 2 - 0.9), z: c.z + (r() - 0.5) * 1.5, w: 1.4 + r() * 1.2, color: r() < 0.6 ? "#c0392b" : "#2e86c1" });
      }
    }
    return { toldos, telas, mesas, cajas, frutas, alfombras };
  }, [casas, anchoCalle, acera, r]);

  const rayas = [useRayas(TOLDOS[0][0], TOLDOS[0][1]), useRayas(TOLDOS[1][0], TOLDOS[1][1]), useRayas(TOLDOS[2][0], TOLDOS[2][1]), useRayas(TOLDOS[3][0], TOLDOS[3][1])];
  const telas = [useTela(TELAS[0]), useTela(TELAS[1]), useTela(TELAS[2]), useTela(TELAS[3])];

  const refCaja = useRef<THREE.InstancedMesh>(null), refFruta = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), col = new THREE.Color();
    datos.cajas.forEach((c, i) => {
      m.makeTranslation(c.x, c.y, c.z);
      refCaja.current?.setMatrixAt(i, m);
      refCaja.current?.setColorAt(i, col.set(c.color));
    });
    datos.frutas.forEach((f, i) => {
      m.makeScale(f.s, f.s, f.s).setPosition(f.x, f.y, f.z);
      refFruta.current?.setMatrixAt(i, m);
      refFruta.current?.setColorAt(i, col.set(f.color));
    });
    for (const rr of [refCaja, refFruta]) if (rr.current) {
      rr.current.instanceMatrix.needsUpdate = true;
      if (rr.current.instanceColor) rr.current.instanceColor.needsUpdate = true;
    }
  }, [datos]);

  return (
    <group>
      {datos.toldos.map((tl, i) => {
        const tex = rayas[tl.tipo];
        return (
          <group key={`t${i}`} position={[tl.x, 2.55, tl.z]} rotation={[0, tl.lado > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <group rotation-x={0.55}>
              <mesh>
                <planeGeometry args={[tl.w, 1.5]} />
                {tex ? <meshStandardMaterial key={tex.uuid} map={tex} side={THREE.DoubleSide} roughness={0.85} /> : <meshStandardMaterial color={TOLDOS[tl.tipo][0]} side={THREE.DoubleSide} />}
              </mesh>
            </group>
          </group>
        );
      })}
      {datos.telas.map((tl, i) => {
        const tex = telas[tl.tipo];
        return (
          <mesh key={`c${i}`} position={[tl.x, tl.y - tl.alto / 2, tl.z]} rotation-y={tl.lado > 0 ? -Math.PI / 2 : Math.PI / 2}>
            <planeGeometry args={[0.7, tl.alto]} />
            {tex ? <meshStandardMaterial key={tex.uuid} map={tex} side={THREE.DoubleSide} roughness={0.9} /> : <meshStandardMaterial color={TELAS[tl.tipo][0]} />}
          </mesh>
        );
      })}
      {datos.mesas.map((m, i) => (
        <group key={`m${i}`} position={[m.x, 0, m.z]}>
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[0.75, 0.08, m.w]} />
            <meshStandardMaterial color="#7a5a3a" roughness={0.9} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, 0.36, (s * m.w) / 2.4]}>
              <boxGeometry args={[0.6, 0.72, 0.06]} />
              <meshStandardMaterial color="#5a4028" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      <instancedMesh ref={refCaja} args={[undefined, undefined, Math.max(1, datos.cajas.length)]} frustumCulled={false}>
        <boxGeometry args={[0.42, 0.22, 0.42]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={refFruta} args={[undefined, undefined, Math.max(1, datos.frutas.length)]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      {datos.alfombras.map((al, i) => (
        <mesh key={`a${i}`} rotation-x={-Math.PI / 2} position={[al.x, 0.015, al.z]}>
          <planeGeometry args={[1.2, al.w]} />
          <meshStandardMaterial color={al.color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
