import React, { useMemo } from "react";
import * as THREE from "three";
import { Brillos, CharcoLuz } from "../mundos/base";
import { azar, progreso, suave, texturaBrillo, texturaHumo, useLienzo, V3 } from "../util";
import { LETRA } from "../estilo";

type Base = { t: number; k?: number; en?: V3; escala?: number };

// ---------------------------------------------------------------- fuego con humo negro (carro quemado, ataque, incendio)
// Llamas = bolitas de luz que suben y se achican (aditivas). Humo = manchas oscuras que suben, crecen y se van.
export const Fuego: React.FC<Base & { tam?: number; humo?: boolean | string; llamas?: boolean; t0?: number; viento?: [number, number]; brasas?: boolean }> = (p) => {
  const pos = p.en ?? [0, 0, 0];
  const tam = (p.tam ?? 1) * (p.escala ?? 1);
  const arranque = suave(progreso(p.t, p.t0 ?? -99, (p.t0 ?? -99) + 0.6)) * (p.k ?? 1);
  const r = useMemo(() => azar(5), []);
  const semillas = useMemo(() => Array.from({ length: 26 }, () => [r(), r(), r(), r()]), [r]);
  const humos = useMemo(() => Array.from({ length: 22 }, () => [r(), r(), r()]), [r]);
  const viento = p.viento ?? [0.5, -0.15];
  const t = p.t;
  const brasas = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const a = semillas[i % semillas.length];
        return { a };
      }),
    [semillas],
  );
  if (arranque <= 0.001) return null;
  const colorHumo = typeof p.humo === "string" ? p.humo : "#1b1715";
  const puntosBrasas = p.brasas === false ? [] : brasas.map(({ a }, i) => {
    const ciclo = (t * (0.35 + a[0] * 0.3) + a[1]) % 1;
    return {
      p: [(a[2] - 0.5) * 1.2 * tam + viento[0] * ciclo * 2 * tam, ciclo * 3.2 * tam, (a[3] - 0.5) * 1.0 * tam] as V3,
      tam: 0.07 * tam,
      color: "#ffb347",
      visible: ciclo < 0.85 ? 1 : 0,
    };
  });
  return (
    <group position={pos}>
      {p.llamas !== false
        ? semillas.map((a, i) => {
            const ciclo = (t * (1.1 + a[0] * 0.9) + a[1]) % 1; // cada llama nace abajo y muere arriba
            const alto = ciclo * 1.5 * tam;
            const ancho = (0.9 - ciclo * 0.7) * (0.6 + a[2] * 0.6) * tam;
            const x = (a[2] - 0.5) * 1.1 * tam + Math.sin(t * 6 + i) * 0.06 * tam + viento[0] * ciclo * 0.4 * tam;
            const z = (a[3] - 0.5) * 0.9 * tam;
            const col = ciclo < 0.3 ? "#fff2b0" : ciclo < 0.6 ? "#ffb02e" : "#ff5a1a";
            return (
              <sprite key={i} position={[x, 0.25 * tam + alto, z]} scale={[ancho * arranque, ancho * 1.4 * arranque, 1]}>
                <spriteMaterial map={texturaBrillo()} color={col} transparent opacity={(1 - ciclo) * 0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
              </sprite>
            );
          })
        : null}
      {p.llamas !== false ? (
        <>
          <sprite position={[0, 0.9 * tam, 0]} scale={[5 * tam * arranque, 5 * tam * arranque, 1]}>
            <spriteMaterial map={texturaBrillo()} color="#ff8a2a" transparent opacity={0.4 + Math.sin(t * 13) * 0.05} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <CharcoLuz p={[0, 0.03, 0]} tam={7 * tam} color="#ff8a3a" fuerza={0.55 * arranque} />
          <pointLight position={[0, 1.2 * tam, 0.6 * tam]} color="#ff8a3a" intensity={(18 + Math.sin(t * 11) * 3) * tam * arranque} distance={14 * tam} decay={1.6} />
        </>
      ) : null}
      {puntosBrasas.length ? <Brillos puntos={puntosBrasas} /> : null}
      {p.humo !== false
        ? humos.map((a, i) => {
            const ciclo = (t * (0.09 + a[0] * 0.05) + a[1]) % 1;
            const sube = ciclo * 13 * tam;
            const crece = (1.3 + ciclo * 6 + a[2]) * tam;
            const x = (a[2] - 0.5) * 0.8 * tam + viento[0] * sube * 0.6 + Math.sin(t * 0.7 + i) * 0.3 * tam;
            const z = viento[1] * sube * 0.6;
            const op = Math.min(1, ciclo * 6) * (1 - ciclo) * 0.75;
            return (
              <sprite key={`h${i}`} position={[x, 1.4 * tam + sube, z]} scale={[crece * arranque, crece * arranque, 1]} renderOrder={2}>
                <spriteMaterial map={texturaHumo()} color={colorHumo} transparent opacity={op} depthWrite={false} rotation={a[0] * 6 + t * 0.1} />
              </sprite>
            );
          })
        : null}
    </group>
  );
};

// ---------------------------------------------------------------- celular con mensajes (una amenaza, un chat, un audio)
// Pantalla dibujada en un lienzo: cabecera, burbujas (rayitas o texto) y un brillo de color detrás.
export const Celular: React.FC<
  Base & { mensajes?: string[]; titulo?: string; brillo?: string; rot?: V3; nuevos?: number; t0?: number; cada?: number; flota?: boolean }
> = (p) => {
  const pos = p.en ?? [0, 2, 0];
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const n = p.mensajes?.length ?? 6;
  const t0 = p.t0 ?? -99, cada = p.cada ?? 0.45;
  const visibles = Math.max(0, Math.min(n, Math.floor((p.t - t0) / cada) + 1));
  const tex = useLienzo(
    540,
    1080,
    (c) => {
      c.fillStyle = "#0e1118";
      c.fillRect(0, 0, 540, 1080);
      // cabecera
      c.fillStyle = "#1a1f2b";
      c.fillRect(0, 0, 540, 150);
      c.fillStyle = "#3a4256";
      c.beginPath();
      c.arc(80, 95, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e8ecf4";
      c.font = `700 34px ${LETRA}`;
      c.fillText(p.titulo ?? "Desconocido", 135, 92);
      c.fillStyle = "#7c869c";
      c.font = `500 24px ${LETRA}`;
      c.fillText("en línea", 135, 124);
      const r = azar(3);
      let y = 200;
      for (let i = 0; i < Math.min(n, visibles); i++) {
        const mio = i % 3 === 2;
        const texto = p.mensajes?.[i];
        const w = texto ? Math.min(400, 40 + texto.length * 15) : 180 + r() * 200;
        const lineas = texto ? Math.ceil((texto.length * 15) / 380) : 1 + Math.floor(r() * 2);
        const h = 34 + lineas * 34;
        const x = mio ? 540 - 30 - w : 30;
        c.fillStyle = mio ? "#2b5d8a" : "#252b3a";
        c.beginPath();
        c.roundRect(x, y, w, h, 22);
        c.fill();
        if (texto) {
          c.fillStyle = "#f2f4f8";
          c.font = `600 28px ${LETRA}`;
          const palabras = texto.split(" ");
          let linea = "", yy = y + 44;
          for (const pa of palabras) {
            if (c.measureText(linea + pa).width > w - 40 && linea) {
              c.fillText(linea.trim(), x + 20, yy);
              linea = "";
              yy += 34;
            }
            linea += pa + " ";
          }
          c.fillText(linea.trim(), x + 20, yy);
        } else {
          c.fillStyle = "rgba(255,255,255,0.55)";
          for (let l = 0; l < lineas; l++) c.fillRect(x + 22, y + 26 + l * 34, (w - 44) * (l === lineas - 1 ? 0.6 : 1), 12);
        }
        y += h + 22;
      }
    },
    [visibles, p.titulo, (p.mensajes ?? []).join("|")],
  );
  const flota = p.flota === false ? 0 : Math.sin(p.t * 1.6) * 0.06;
  const rot = p.rot ?? [-0.08, 0.25, 0.05];
  return (
    <group position={[pos[0], pos[1] + flota, pos[2]]} rotation={rot} scale={[esc, esc, esc]}>
      {p.brillo !== "" ? (
        <sprite position={[0, 0, -0.4]} scale={[6, 7, 1]}>
          <spriteMaterial map={texturaBrillo()} color={p.brillo ?? "#ff3030"} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ) : null}
      <mesh>
        <boxGeometry args={[1.6, 3.2, 0.14]} />
        <meshStandardMaterial color="#15171c" roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.0715]}>
        <planeGeometry args={[1.46, 3.02]} />
        {tex ? <meshBasicMaterial key={tex.uuid} map={tex} toneMapped={false} /> : <meshBasicMaterial color="#0e1118" />}
      </mesh>
      <mesh position={[0, 1.42, 0.075]}>
        <planeGeometry args={[0.38, 0.09]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
};
