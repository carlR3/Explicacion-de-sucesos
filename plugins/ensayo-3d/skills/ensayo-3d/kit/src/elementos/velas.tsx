import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Brillos } from "../mundos/base";
import { azar, progreso, rebote, V3 } from "../util";

// Velas: cada una es una vida (muertos, víctimas). Aparecen de una en una mientras sube la cifra.
export const Velas: React.FC<{
  cantidad: number;
  centro?: V3;
  ancho?: number;
  profundidad?: number;
  forma?: "rect" | "circulo" | "calle";
  aparecen?: { t0: number; t1: number };
  grandes?: boolean; // velas grandes en primer plano (pocas)
  t: number;
  semilla?: number;
}> = ({ cantidad, centro = [0, 0, -10], ancho = 14, profundidad = 24, forma = "rect", aparecen, grandes, t, semilla = 5 }) => {
  const n = Math.max(1, Math.round(cantidad));
  const rV = useRef<THREE.InstancedMesh>(null), rL = useRef<THREE.InstancedMesh>(null);
  const esc = grandes ? 3.2 : 1;
  const base = useMemo(() => {
    const r = azar(semilla);
    return Array.from({ length: n }, (_, i) => {
      let x: number, z: number;
      if (forma === "circulo") {
        const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * ancho / 2;
        x = centro[0] + Math.cos(a) * rr;
        z = centro[2] + Math.sin(a) * rr * (profundidad / ancho);
      } else {
        x = centro[0] + (r() - 0.5) * ancho;
        z = centro[2] + (r() - 0.5) * profundidad;
      }
      const alto = (0.18 + r() * 0.32) * esc;
      return { x, z, alto, orden: r(), fase: r() * 10, i };
    });
  }, [n, centro, ancho, profundidad, forma, semilla, esc]);

  const visibles = base.map((b) => (aparecen ? rebote(progreso(t, aparecen.t0 + (aparecen.t1 - aparecen.t0) * b.orden, aparecen.t0 + (aparecen.t1 - aparecen.t0) * b.orden + 0.3)) : 1));

  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    base.forEach((b, i) => {
      const k = Math.max(0.0001, visibles[i]);
      s.set(0.055 * esc * k, b.alto * k, 0.055 * esc * k);
      v.set(b.x, (b.alto * k) / 2, b.z);
      m.compose(v, q, s);
      rV.current!.setMatrixAt(i, m);
      const parpa = 1 + Math.sin(t * 11 + b.fase) * 0.12;
      s.set(0.035 * esc * k, 0.085 * esc * k * parpa, 0.035 * esc * k);
      v.set(b.x, b.alto * k + 0.06 * esc, b.z);
      m.compose(v, q, s);
      rL.current!.setMatrixAt(i, m);
    });
    rV.current!.instanceMatrix.needsUpdate = true;
    rL.current!.instanceMatrix.needsUpdate = true;
  });

  const puntos = useMemo(
    () => base.map((b) => ({ p: [b.x, b.alto + 0.07 * esc, b.z] as V3, tam: 0.85 * esc, fase: b.fase })),
    [base, esc],
  );
  const conVis = puntos.map((q, i) => ({ ...q, visible: visibles[i] > 0.05 ? visibles[i] : 0 }));
  return (
    <group>
      <instancedMesh ref={rV} args={[undefined, undefined, n]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 10]} />
        <meshStandardMaterial color="#fff2dc" emissive="#ffa850" emissiveIntensity={0.55} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={rL} args={[undefined, undefined, n]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#fff1c0" toneMapped={false} />
      </instancedMesh>
      <BrillosVivos puntos={conVis} t={t} />
    </group>
  );
};

// Los halos se recalculan cuando cambia cuáles están visibles
const BrillosVivos: React.FC<{ puntos: any[]; t: number }> = ({ puntos, t }) => {
  const clave = puntos.map((p) => (p.visible > 0 ? Math.round(p.visible * 10) : 0)).join("");
  const memo = useMemo(() => puntos, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Brillos puntos={memo} color="#ffb24e" tiempo={t} parpadeo={1} />;
};
