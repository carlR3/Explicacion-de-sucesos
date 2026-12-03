import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Escena } from "./Escena";
import type { Guion } from "./tipos";
import { Cierre, Fuentes, MarcaAgua, Subtitulos, Vineta } from "./capas/capas";

// El video completo: escenas 3D una tras otra, subtítulos arriba, voz. Sin marca por defecto; si el plan trae
// «marca», se le pone el logo de agua abajo y la placa final.
// Sin música ni efectos de sonido (eso lo pone Carlos en la edición).
export const Ensayo: React.FC<Guion> = (g) => {
  const { fps, durationInFrames } = useVideoConfig();
  const finVoz = g.duracionVoz + 0.35;
  const cierreDesde = Math.round(finVoz * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05060b" }}>
      <Fuentes />
      {g.escenas.map((e, i) => {
        const desde = Math.round(e.ini * fps);
        const ultima = i + 1 >= g.escenas.length;
        const hasta = !ultima ? Math.round(g.escenas[i + 1].ini * fps) : g.marca ? cierreDesde : durationInFrames;
        if (hasta <= desde) return null;
        return (
          <Sequence key={i} from={desde} durationInFrames={hasta - desde} name={`${i + 1} ${e.mundo}${e.nota ? " · " + e.nota : ""}`}>
            <Escena e={{ ...e, fin: hasta / fps }} />
          </Sequence>
        );
      })}
      <Vineta />
      <Subtitulos palabras={g.palabras} claves={g.claves} hasta={finVoz} estilo={g.subtitulos} />
      {g.marca ? (
        <>
          <MarcaAgua marca={g.marca} hasta={finVoz} />
          <Sequence from={cierreDesde} durationInFrames={Math.max(1, durationInFrames - cierreDesde)} name="cierre">
            <Cierre marca={g.marca} />
          </Sequence>
        </>
      ) : null}
      {g.voz ? <Audio src={staticFile(g.voz)} /> : null}
    </AbsoluteFill>
  );
};
