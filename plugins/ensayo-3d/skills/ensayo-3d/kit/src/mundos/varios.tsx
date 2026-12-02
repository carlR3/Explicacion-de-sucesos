import React, { useMemo } from "react";
import * as THREE from "three";
import { Ambiente, FACHADAS } from "../estilo";
import { azar, texturaBrillo, useLienzo, V3 } from "../util";
import { Brillos, CharcoLuz, ConoLuz, Halo, Montanas } from "./base";

type P = { a: Ambiente; o: Record<string, any>; t: number };

// Solo cielo y piso (para objetos sueltos: balanza, calendario, tubos...)
export const Vacio: React.FC<P> = ({ a, o }) => (
  <group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -40]}>
      <planeGeometry args={[600, 600]} />
      <meshStandardMaterial color={o.colorPiso ?? a.suelo} roughness={1} />
    </mesh>
    {o.montanas ? <Montanas color={new THREE.Color(a.niebla).lerp(new THREE.Color(a.cielo[1]), 0.35).getStyle()} volcan={false} /> : null}
    {o.foco !== false ? (
      <group>
        <pointLight position={[2, 9, 7]} intensity={o.focoFuerza ?? 90} distance={40} decay={1.6} color={o.focoColor ?? "#fff1dc"} />
        <CharcoLuz p={[0, 0, 0]} tam={o.focoTam ?? 12} color={o.focoColor ?? "#ffe2b8"} fuerza={0.35} />
        <Halo p={[0, 3, -6]} tam={22} color={o.focoColor ?? "#ffd9a8"} fuerza={0.12} />
      </group>
    ) : null}
  </group>
);

// Explanada: arena, campo o pista (para formaciones de soldados, helicópteros, multitudes enormes)
export const Explanada: React.FC<P> = ({ a, o }) => {
  const suelo = o.suelo === "cesped" ? "#5d8a45" : o.suelo === "pista" ? "#6a6a70" : o.suelo === "tierra" ? "#8a6a4a" : o.colorPiso ?? "#dcc79c";
  const rejilla = useLienzo(512, 512, (c) => {
    c.fillStyle = suelo;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "rgba(0,0,0,0.06)";
    c.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 512);
      c.stroke();
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(512, i);
      c.stroke();
    }
  }, [suelo]);
  if (rejilla) {
    rejilla.wrapS = rejilla.wrapT = THREE.RepeatWrapping;
    rejilla.repeat.set(60, 60);
  }
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -60]}>
        <planeGeometry args={[700, 700]} />
        <meshStandardMaterial key={rejilla ? rejilla.uuid : "sin"} color={rejilla && o.rejilla !== false ? "#ffffff" : suelo} map={o.rejilla === false ? null : rejilla} roughness={1} />
      </mesh>
      {o.pista ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -30]}>
          <planeGeometry args={[10, 140]} />
          <meshStandardMaterial color="#55555c" roughness={1} />
        </mesh>
      ) : null}
      {o.montanas !== false ? <Montanas color={new THREE.Color(a.niebla).lerp(new THREE.Color(a.cielo[1]), 0.3).getStyle()} volcan={false} alto={14} z={-200} /> : null}
    </group>
  );
};

// Plaza grande rodeada de edificios con balcones (mítines, elecciones, protestas)
export const Plaza: React.FC<P> = ({ a, o, t }) => {
  const r = useMemo(() => azar(o.semilla ?? 4), [o.semilla]);
  const fachadas = useMemo(() => {
    const out: { p: V3; w: number; h: number; rot: number; color: string }[] = [];
    const lado = o.tam ?? 40;
    for (let i = -4; i <= 4; i++) {
      out.push({ p: [i * 9, 0, -lado], w: 9, h: 14 + r() * 4, rot: 0, color: o.color ?? FACHADAS[(i + 9) % FACHADAS.length] });
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++) out.push({ p: [s * lado * 0.9, 0, -lado + 4 + k * 9], w: 9, h: 13 + r() * 4, rot: (-s * Math.PI) / 2, color: o.color ?? FACHADAS[(k * 3 + (s > 0 ? 1 : 0)) % FACHADAS.length] });
    return out;
  }, [o.tam, o.color, r]);
  const ventana = useLienzo(256, 512, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 256, 512);
    const r = azar(12);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 3; x++) {
        const on = r() < 0.6;
        c.fillStyle = on ? "#f7c27e" : "#1b1d28";
        c.beginPath();
        c.roundRect(22 + x * 78, 30 + y * 96, 50, 66, [25, 25, 3, 3]);
        c.fill();
        c.fillStyle = "#2a2530";
        c.fillRect(16 + x * 78, 98 + y * 96, 62, 7);
      }
  }, []);
  const luces = useMemo(() => fachadas.flatMap((f) => (a.ventanas > 0.2 ? [{ p: [f.p[0], 6, f.p[2] + (f.rot === 0 ? 1 : 0)] as V3, tam: 8, color: "#ffb870" }] : [])), [fachadas, a.ventanas]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -10]}>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color={o.colorPiso ?? "#6a5a52"} roughness={1} />
      </mesh>
      {fachadas.map((f, i) => (
        <group key={i} position={f.p} rotation-y={f.rot}>
          <mesh position={[0, f.h / 2, -1]}>
            <boxGeometry args={[f.w, f.h, 2]} />
            <meshStandardMaterial color={f.color} roughness={0.9} />
          </mesh>
          <mesh position={[0, f.h / 2 + 0.6, 0.02]}>
            <planeGeometry args={[f.w - 0.6, f.h - 3]} />
            <meshStandardMaterial key={ventana ? (ventana as any).uuid : "sin-textura"} map={ventana} emissive="#ffffff" emissiveMap={a.ventanas > 0.2 ? ventana : null} emissiveIntensity={a.ventanas > 0.2 ? 0.55 : 0} transparent alphaTest={0.01} color="#ffffff" />
          </mesh>
          <mesh position={[0, 1.6, 0.05]}>
            <boxGeometry args={[f.w, 3.2, 0.3]} />
            <meshStandardMaterial color={new THREE.Color(f.color).multiplyScalar(0.75)} />
          </mesh>
        </group>
      ))}
      {luces.length ? <Brillos puntos={luces} tiempo={t} /> : null}
    </group>
  );
};

// Escenario de teatro: piso de madera, telón rojo, focos de colores, público de espaldas abajo
export const Escenario: React.FC<P> = ({ a, o, t }) => {
  const focos: { x: number; color: string }[] = o.focos ?? [{ x: -1.6, color: "#ff5a4a" }, { x: 1.6, color: "#ffd28a" }];
  const publico = useMemo(() => {
    const r = azar(3);
    const out: V3[] = [];
    for (let fila = 0; fila < 4; fila++) for (let i = -9; i <= 9; i++) out.push([i * 0.9 + (fila % 2) * 0.45 + (r() - 0.5) * 0.2, -0.4 + fila * 0.0, 7 + fila * 1.1]);
    return out;
  }, []);
  const telon = o.telon ?? "#7a1620";
  return (
    <group>
      {/* tarima */}
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[16, 0.5, 8]} />
        <meshStandardMaterial color="#6a4228" roughness={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, 6]}>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#0c0809" />
      </mesh>
      {/* telón de fondo con pliegues */}
      {Array.from({ length: 26 }).map((_, i) => (
        <mesh key={i} position={[-7.5 + i * 0.6, 4, -3.6]}>
          <cylinderGeometry args={[0.32, 0.32, 9, 10, 1, true, 0, Math.PI]} />
          <meshStandardMaterial color={telon} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {o.pantalla ? (
        <mesh position={[o.pantalla.x ?? 1.6, 4.3, -3.2]}>
          <planeGeometry args={[3.4, 2.4]} />
          <meshBasicMaterial color={o.pantalla.color ?? "#ffcf8a"} transparent opacity={0.5} />
        </mesh>
      ) : null}
      {focos.map((f, i) => (
        <group key={i}>
          <ConoLuz desde={[f.x, 9, 1]} hacia={[f.x, 0, 0.2]} radio={1.6} color={f.color} fuerza={0.18} />
          <CharcoLuz p={[f.x, 0, 0.2]} tam={4.2} color={f.color} fuerza={0.75} />
          <pointLight position={[f.x, 4, 2]} color={f.color} intensity={18} distance={12} decay={1.6} />
        </group>
      ))}
      {/* público de espaldas */}
      {publico.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#0a0809" />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.17, 10, 8]} />
            <meshStandardMaterial color="#0a0809" />
          </mesh>
        </group>
      ))}
      <Halo p={[0, 6, -3]} tam={14} color={a.luz} fuerza={0.12} />
      {void t}
    </group>
  );
};

// Mesa de madera vista desde arriba (expedientes, documentos, papeles)
export const Mesa: React.FC<P> = ({ o }) => {
  const madera = useLienzo(1024, 1024, (c) => {
    c.fillStyle = o.color ?? "#6b4329";
    c.fillRect(0, 0, 1024, 1024);
    const r = azar(9);
    for (let i = 0; i < 140; i++) {
      c.strokeStyle = `rgba(${r() < 0.5 ? "40,20,10" : "150,100,60"},${0.08 + r() * 0.12})`;
      c.lineWidth = 2 + r() * 6;
      c.beginPath();
      const y = r() * 1024;
      c.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) c.lineTo(x, y + Math.sin(x / 120 + i) * 14 + (r() - 0.5) * 6);
      c.stroke();
    }
    for (let i = 1; i < 6; i++) {
      c.fillStyle = "rgba(20,10,5,0.35)";
      c.fillRect(0, i * 180, 1024, 3);
    }
  }, [o.color]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial key={madera ? (madera as any).uuid : "sin-textura"} map={madera} roughness={0.55} />
      </mesh>
      <pointLight position={[1.5, 6, 2]} intensity={30} distance={20} decay={1.5} color="#ffe2b8" />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
        <planeGeometry args={[18, 18]} />
        <meshBasicMaterial map={texturaBrillo()} color="#ffcf9a" transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};
