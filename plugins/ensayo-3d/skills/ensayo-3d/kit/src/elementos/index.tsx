import React from "react";
import { Silueta } from "./personas";
import { Multitud } from "./multitud";
import { Velas } from "./velas";
import { Bandera } from "./bandera";
import { Avion, Balanza, Barras, Blindado, Bloques, Calendario, Carcel, Casa, Dinero, Documento, Edificio, Helicoptero, Luz, Pancarta, Urna } from "./objetos";
import { Letrero3D, Rotulo } from "./letrero";
import { Celular, Fuego } from "./efectos";

// tipo de elemento en el guion → pieza 3D. Todas reciben t (segundos) y k (0-1: entrando/saliendo).
export const ELEMENTOS: Record<string, React.FC<any>> = {
  multitud: (p) => (p.k > 0.001 ? <group scale={[1, p.k < 1 && !p.aparecen ? p.k : 1, 1]}><Multitud {...p} /></group> : null),
  silueta: (p) => (p.k > 0.001 ? <group scale={[p.k, p.k, p.k]}><Silueta {...p} p={p.en ?? [0, 0, 0]} /></group> : null),
  velas: (p) => <Velas {...p} />,
  bandera: (p) => <Bandera {...p} p={p.en ?? [0, 0, 0]} />,
  helicoptero: Helicoptero,
  blindado: Blindado,
  avion: Avion,
  calendario: Calendario,
  balanza: Balanza,
  barras: Barras,
  bloques: Bloques,
  dinero: Dinero,
  urna: Urna,
  documento: Documento,
  edificio: Edificio,
  carcel: Carcel,
  casa: Casa,
  luz: Luz,
  pancarta: Pancarta,
  fuego: Fuego,
  humo: (p) => <Fuego {...p} llamas={false} brasas={false} />,
  celular: Celular,
  letrero: (p) => <Letrero3D texto={p.texto} p={p.en ?? [0, 2, 0]} alto={p.alto ?? 0.6} k={p.k} estilo={p.estilo} sub={p.sub} />,
  rotulo: (p) => <Rotulo texto={p.texto} p={p.en ?? [0, 2, 0]} ancho={p.ancho} rot={p.rot} color={p.color} fondo={p.fondo} brilla={p.brilla} />,
};
