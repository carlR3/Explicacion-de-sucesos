import React from "react";
import { Composition, staticFile } from "remotion";
import { Ensayo } from "./Ensayo";
import type { Guion } from "./tipos";
import { FPS } from "./estilo";

const vacio: Guion = { palabras: [], escenas: [], duracionVoz: 3, cierre: 0.5 };

export const Root: React.FC = () => (
  <Composition
    id="Ensayo"
    component={Ensayo as any}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={180}
    defaultProps={vacio as any}
    calculateMetadata={async ({ props }) => {
      let g = props as unknown as Guion;
      // el guion puede venir en un archivo (public/guion.json) para no pasar todo por la línea de comandos
      if ((props as any).archivo) {
        const r = await fetch(staticFile((props as any).archivo));
        g = { ...(await r.json()), ...(props as any) };
      }
      const total = g.duracionVoz + 0.35 + (g.cierre ?? (g.marca ? 3 : 0.5));
      return { durationInFrames: Math.max(30, Math.round(total * FPS)), props: g as any };
    }}
  />
);
