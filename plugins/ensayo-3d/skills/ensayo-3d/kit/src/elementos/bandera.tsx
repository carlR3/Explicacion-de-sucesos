import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { progreso, rebote, useTextura, V3 } from "../util";

// Bandera en su asta que ondea. pais = código de dos letras (do, ht, sv, us, es, ve, ca...).
export const Bandera: React.FC<{
  pais: string;
  p: V3;
  alto?: number; // alto del asta
  ancho?: number; // ancho de la tela
  mira?: number;
  sinAsta?: boolean;
  aparece?: number;
  sube?: { t0: number; t1: number }; // se iza
  t: number;
  viento?: number;
}> = ({ pais, p, alto = 4, ancho = 1.6, mira = 0, sinAsta, aparece, sube, t, viento = 1 }) => {
  const tex = useTextura(`banderas/${pais.toLowerCase()}.svg`);
  const geo = useMemo(() => new THREE.PlaneGeometry(ancho, ancho * 0.66, 24, 12), [ancho]);
  const orig = useMemo(() => (geo.attributes.position.array as Float32Array).slice(), [geo]);
  const ref = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => {
    const pos = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = orig[i] + ancho / 2; // 0 en el asta
      const k = x / ancho;
      pos[i + 2] = Math.sin(x * 3.2 - t * 5.5 * viento) * 0.12 * k * viento + Math.sin(x * 6 - t * 8) * 0.03 * k;
      pos[i + 1] = orig[i + 1] - k * k * 0.06;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  });
  const k = aparece !== undefined ? rebote(progreso(t, aparece, aparece + 0.45)) : 1;
  const izado = sube ? progreso(t, sube.t0, sube.t1) : 1;
  const yTela = sinAsta ? 0 : alto - ancho * 0.33 - (1 - izado) * (alto - ancho * 0.8);
  if (!tex) return null;
  return (
    <group position={p} rotation-y={mira} scale={[k, k, k]}>
      {!sinAsta ? (
        <mesh position={[0, alto / 2, 0]}>
          <cylinderGeometry args={[0.035, 0.045, alto, 8]} />
          <meshStandardMaterial color="#d9d9e0" metalness={0.6} roughness={0.35} />
        </mesh>
      ) : null}
      {!sinAsta ? (
        <mesh position={[0, alto + 0.04, 0]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshStandardMaterial color="#e8c35a" metalness={0.7} roughness={0.3} />
        </mesh>
      ) : null}
      <mesh ref={ref} geometry={geo} position={[sinAsta ? 0 : ancho / 2 + 0.03, yTela, 0]}>
        <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} side={THREE.DoubleSide} roughness={0.75} />
      </mesh>
    </group>
  );
};
