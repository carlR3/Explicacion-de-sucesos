import React, { useLayoutEffect } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { AMBIENTES } from "./estilo";
import type { Escena as EscenaT } from "./tipos";
import { aPantalla, camaraDe, camaraThree, estadoCamara } from "./camara";
import { Cielo, Luces, Niebla, Nubes } from "./mundos/base";
import { MUNDOS } from "./mundos";
import { ELEMENTOS } from "./elementos";
import { PastillaCifra, PastillaEtiqueta, valorCifra } from "./capas/capas";
import { progreso, rebote } from "./util";

const NIEBLA_MUNDO: Record<string, [number, number]> = { barrio: [70, 260], mapa: [300, 900], mesa: [80, 300], escenario: [30, 140], vacio: [40, 200] };

const ControlCamara: React.FC<{ e: EscenaT; t: number }> = ({ e, t }) => {
  const { camera } = useThree();
  const cam = camaraDe(e.mundo, e.camara as any);
  useLayoutEffect(() => {
    const s = estadoCamara(cam, t, e.ini, e.fin);
    camera.position.set(...s.pos);
    camera.lookAt(new THREE.Vector3(...s.mira));
    (camera as THREE.PerspectiveCamera).fov = s.fov;
    (camera as THREE.PerspectiveCamera).far = 900;
    camera.updateProjectionMatrix();
  });
  return null;
};

// Visible entre aparece y desaparece (con entrada en saltito y salida rápida)
export function visibilidad(x: { aparece?: number; desaparece?: number }, t: number) {
  const a = x.aparece === undefined ? 1 : rebote(progreso(t, x.aparece, x.aparece + 0.35));
  const d = x.desaparece === undefined ? 1 : 1 - progreso(t, x.desaparece, x.desaparece + 0.25);
  return Math.max(0, Math.min(a, d));
}

export const Escena: React.FC<{ e: EscenaT }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = e.ini + frame / fps; // tiempo absoluto del video
  const porDefecto = e.mundo === "mapa" ? "mapa" : e.mundo === "escenario" ? "escenario" : e.mundo === "barrio" ? "dia" : "atardecer";
  const a = { ...(AMBIENTES[e.ambiente ?? porDefecto] ?? AMBIENTES.atardecer), ...(e.opciones?.ambiente ?? {}) };
  // los mundos de cerca no llevan niebla (se veía todo lavado)
  const niebla = NIEBLA_MUNDO[e.mundo];
  const Mundo = MUNDOS[e.mundo] ?? MUNDOS.vacio;
  const cam = camaraDe(e.mundo, e.camara as any);
  const c3 = camaraThree(cam, t, e.ini, e.fin, width / height);
  return (
    <AbsoluteFill style={{ backgroundColor: a.cielo[1] }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 900, position: [0, 3, 12] }}>
        <ControlCamara e={e} t={t} />
        <Niebla a={a} cerca={e.opciones?.nieblaCerca ?? niebla?.[0]} lejos={e.opciones?.nieblaLejos ?? niebla?.[1]} />
        <Cielo a={a} />
        {e.mundo !== "mapa" && e.opciones?.nubes !== false ? <Nubes a={a} t={t} /> : null}
        <Luces a={a} fuerza={e.opciones?.luz ?? 1} />
        <Mundo a={a} o={e.opciones ?? {}} t={t} e={e} />
        {(e.elementos ?? []).map((el, i) => {
          const Comp = ELEMENTOS[el.tipo];
          if (!Comp) return null;
          const vis = visibilidad(el, t);
          if (vis <= 0.001 && el.desaparece !== undefined && t > el.desaparece) return null;
          return <Comp key={i} {...el} t={t} k={vis} a={a} />;
        })}
      </ThreeCanvas>
      {/* etiquetas y cifras pegadas al mundo */}
      {(e.etiquetas ?? []).map((et, i) => {
        const k = visibilidad(et, t);
        if (k <= 0.001) return null;
        const p = et.en ? aPantalla(et.en, c3, width, height) : { x: (et.pantalla?.[0] ?? 0.5) * width, y: (et.pantalla?.[1] ?? 0.5) * height, detras: false };
        if (p.detras) return null;
        return <PastillaEtiqueta key={i} texto={et.texto} sub={et.sub} estilo={et.estilo} x={p.x} y={p.y} k={k} tam={et.tam} />;
      })}
      {(e.cifras ?? []).map((c, i) => {
        const k = visibilidad({ aparece: c.aparece ?? c.t0, desaparece: c.desaparece }, t);
        if (k <= 0.001) return null;
        const p = c.en ? aPantalla(c.en, c3, width, height) : { x: (c.pantalla?.[0] ?? 0.5) * width, y: (c.pantalla?.[1] ?? 0.5) * height, detras: false };
        if (p.detras) return null;
        return <PastillaCifra key={i} valor={valorCifra(c, t)} unidad={c.unidad} estilo={c.estilo} x={p.x} y={p.y} k={k} />;
      })}
    </AbsoluteFill>
  );
};
