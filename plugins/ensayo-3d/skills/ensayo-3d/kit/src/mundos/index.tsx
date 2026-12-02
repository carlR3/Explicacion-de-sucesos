import React from "react";
import { Calle } from "./calle";
import { Mapa } from "./mapa";
import { Escenario, Explanada, Mesa, Plaza, Vacio } from "./varios";

// mundo del guion → escenario 3D
export const MUNDOS: Record<string, React.FC<any>> = {
  calle: Calle,
  plaza: Plaza,
  explanada: Explanada,
  escenario: Escenario,
  mapa: Mapa,
  mesa: Mesa,
  vacio: Vacio,
};
