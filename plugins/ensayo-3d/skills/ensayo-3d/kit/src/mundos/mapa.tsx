import React, { useMemo } from "react";
import * as THREE from "three";
import { geoBounds, geoMercator, GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import mundo50 from "world-atlas/countries-50m.json";
import mundo10 from "world-atlas/countries-10m.json";
import { Ambiente, C } from "../estilo";
import { azar, progreso, rebote, suave, texturaBrillo, useLienzo, useTextura, V3 } from "../util";
import { Brillos } from "./base";
import { Letrero3D } from "../elementos/letrero";

// Código de dos letras (el mismo de las banderas) → nombre en world-atlas
export const PAISES: Record<string, string> = {
  do: "Dominican Rep.", ht: "Haiti", sv: "El Salvador", us: "United States of America", ca: "Canada", mx: "Mexico", cu: "Cuba",
  pr: "Puerto Rico", jm: "Jamaica", bs: "Bahamas", gt: "Guatemala", hn: "Honduras", ni: "Nicaragua", cr: "Costa Rica", pa: "Panama",
  bz: "Belize", co: "Colombia", ve: "Venezuela", ec: "Ecuador", pe: "Peru", bo: "Bolivia", br: "Brazil", ar: "Argentina", cl: "Chile",
  py: "Paraguay", uy: "Uruguay", gy: "Guyana", sr: "Suriname", tt: "Trinidad and Tobago", bb: "Barbados", aw: "Aruba", cw: "Curaçao",
  es: "Spain", pt: "Portugal", fr: "France", de: "Germany", it: "Italy", gb: "United Kingdom", nl: "Netherlands", be: "Belgium",
  ch: "Switzerland", pl: "Poland", se: "Sweden", no: "Norway", ua: "Ukraine", ru: "Russia", tr: "Turkey", il: "Israel", ps: "Palestine",
  ir: "Iran", sa: "Saudi Arabia", eg: "Egypt", ma: "Morocco", cn: "China", jp: "Japan", kr: "South Korea", kp: "North Korea", tw: "Taiwan",
  in: "India", gr: "Greece", ie: "Ireland", at: "Austria", dk: "Denmark", fi: "Finland", ng: "Nigeria", za: "South Africa", au: "Australia",
  ae: "United Arab Emirates", qa: "Qatar", iq: "Iraq", sy: "Syria", lb: "Lebanon", af: "Afghanistan", pk: "Pakistan", ph: "Philippines",
  vn: "Vietnam", th: "Thailand", id: "Indonesia", kz: "Kazakhstan", ro: "Romania", hu: "Hungary", cz: "Czechia", rs: "Serbia",
};

// Ciudades y pueblos de RD (y capitales vecinas) para poner marcadores por nombre: {"lugar": "Santiago"}
export const LUGARES: Record<string, [number, number]> = {
  "santo domingo": [-69.931, 18.486], "santo domingo este": [-69.857, 18.488], "santo domingo norte": [-69.906, 18.56], "santo domingo oeste": [-70.0, 18.5],
  "los alcarrizos": [-70.017, 18.517], "boca chica": [-69.607, 18.45], santiago: [-70.697, 19.452], "puerto plata": [-70.688, 19.793],
  sosua: [-70.517, 19.752], cabarete: [-70.408, 19.749], "la romana": [-68.973, 18.427], "san pedro de macoris": [-69.309, 18.454],
  higuey: [-68.708, 18.615], "punta cana": [-68.373, 18.56], bavaro: [-68.4, 18.68], "la vega": [-70.53, 19.222], moca: [-70.525, 19.394],
  "san francisco de macoris": [-70.253, 19.301], bani: [-70.331, 18.28], "san cristobal": [-70.107, 18.418], azua: [-70.735, 18.453],
  barahona: [-71.101, 18.209], "san juan de la maguana": [-71.229, 18.807], "san juan": [-71.229, 18.807], bonao: [-70.409, 18.942],
  cotui: [-70.149, 19.053], montecristi: [-71.645, 19.848], dajabon: [-71.708, 19.548], mao: [-71.078, 19.552], nagua: [-69.847, 19.376],
  samana: [-69.336, 19.206], "las terrenas": [-69.542, 19.311], "hato mayor": [-69.256, 18.762], "el seibo": [-69.039, 18.765],
  jarabacoa: [-70.636, 19.117], constanza: [-70.745, 18.909], pedernales: [-71.744, 18.038], neiba: [-71.419, 18.481], "monte plata": [-69.784, 18.807],
  "elias pina": [-71.704, 19.144], comendador: [-71.704, 19.144], jimani: [-71.85, 18.49], "puerto principe": [-72.335, 18.539],
  "cap haitien": [-72.2, 19.76], "cabo haitiano": [-72.2, 19.76], "san salvador": [-89.19, 13.69], "san juan pr": [-66.105, 18.466],
  "la habana": [-82.366, 23.113], miami: [-80.192, 25.762], "nueva york": [-74.006, 40.713], madrid: [-3.704, 40.417], caracas: [-66.904, 10.481],
  bogota: [-74.072, 4.711], "ciudad de mexico": [-99.133, 19.433], washington: [-77.037, 38.907], panama: [-79.52, 8.98],
};

const ESCALA = 1; // 1 unidad del mundo = 1 unidad proyectada

type Pais = { nombre: string; codigo?: string; anillos: [number, number][][][]; caja: [number, number, number, number]; centro: [number, number] };

function cargarPaises(detalle: "alto" | "medio") {
  const topo: any = detalle === "alto" ? mundo10 : mundo50;
  const fc: any = feature(topo, topo.objects.countries);
  return fc.features as any[];
}

export type MapaOpciones = {
  enfoque?: string[]; // países que deben caber en pantalla (códigos)
  region?: { lon: [number, number]; lat: [number, number] };
  detalle?: "alto" | "medio";
  resaltar?: { pais: string; color?: string; bandera?: boolean; aparece?: number; sube?: number; brillo?: boolean }[];
  marcadores?: { lon?: number; lat?: number; lugar?: string; nombre?: string; aparece?: number; color?: string; objetivo?: boolean }[];
  flechas?: { de: [number, number] | string; a: [number, number] | string; t0: number; t1: number; color?: string }[];
  nombres?: { pais: string; texto?: string; aparece?: number; desaparece?: number }[];
  mancha?: { pais: string; color?: string; t0: number; t1: number; cubre?: number; desde?: string; radio?: number }; // algo que se esparce (pandillas, sequía…) desde un lugar
  colorTierra?: string;
  colorMar?: string;
};

export const Mapa: React.FC<{ a: Ambiente; o: MapaOpciones & Record<string, any>; t: number }> = ({ o, t }) => {
  const detalle = o.detalle ?? "medio";
  const feats = useMemo(() => cargarPaises(detalle), [detalle]);

  // proyección: los países del enfoque llenan la pantalla vertical
  const proy: GeoProjection = useMemo(() => {
    const enfoque = (o.enfoque ?? ["do", "ht"]).map((c) => PAISES[c]).filter(Boolean);
    let caja: [[number, number], [number, number]];
    if (o.region) caja = [[o.region.lon[0], o.region.lat[0]], [o.region.lon[1], o.region.lat[1]]];
    else {
      const bs = feats.filter((f) => enfoque.includes(f.properties.name)).map((f) => geoBounds(f));
      if (!bs.length) bs.push([[-75, 17], [-68, 20]] as any);
      caja = [[Math.min(...bs.map((b) => b[0][0])), Math.min(...bs.map((b) => b[0][1]))], [Math.max(...bs.map((b) => b[1][0])), Math.max(...bs.map((b) => b[1][1]))]];
    }
    const margen = o.margen ?? 0.25;
    const dl = (caja[1][0] - caja[0][0]) * margen, dt = (caja[1][1] - caja[0][1]) * margen;
    // MultiPoint con las esquinas: así no importa el sentido del polígono (d3 lo leería como «todo el mundo menos esto»)
    const geo = { type: "MultiPoint", coordinates: [[caja[0][0] - dl, caja[0][1] - dt], [caja[1][0] + dl, caja[0][1] - dt], [caja[1][0] + dl, caja[1][1] + dt], [caja[0][0] - dl, caja[1][1] + dt]] };
    return geoMercator().fitExtent([[-7, -11], [7, 11]], geo as any);
  }, [feats, o.enfoque, o.region, o.margen]);

  const paises: Pais[] = useMemo(() => {
    const out: Pais[] = [];
    const codigoDe = Object.fromEntries(Object.entries(PAISES).map(([k, v]) => [v, k]));
    for (const f of feats) {
      const g = f.geometry;
      if (!g) continue;
      const polis = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      const anillos: [number, number][][][] = [];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const poli of polis) {
        const ps = poli.map((anillo: [number, number][]) =>
          anillo.map((ll) => {
            const p = proy(ll)!;
            x0 = Math.min(x0, p[0]);
            x1 = Math.max(x1, p[0]);
            y0 = Math.min(y0, p[1]);
            y1 = Math.max(y1, p[1]);
            return [p[0] * ESCALA, p[1] * ESCALA] as [number, number];
          }),
        );
        anillos.push(ps);
      }
      if (x1 < -60 || x0 > 60 || y1 < -80 || y0 > 80) continue; // fuera de lo que se ve
      if (x1 - x0 > 400) continue; // países que dan la vuelta al mundo en la proyección
      out.push({ nombre: f.properties.name, codigo: codigoDe[f.properties.name], anillos, caja: [x0, y0, x1, y1], centro: [(x0 + x1) / 2, (y0 + y1) / 2] });
    }
    return out;
  }, [feats, proy]);

  const mar = useLienzo(1024, 1024, (c) => {
    c.fillStyle = o.colorMar ?? C.mar;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `rgba(140,200,255,${0.03 + (i % 5) * 0.012})`;
      c.lineWidth = 6 + (i % 4) * 5;
      c.beginPath();
      const y = (i * 97) % 1024;
      c.moveTo(-50, y);
      c.bezierCurveTo(300, y - 60, 700, y + 60, 1100, y - 20);
      c.stroke();
    }
  }, [o.colorMar]);
  if (mar) {
    mar.wrapS = mar.wrapT = THREE.RepeatWrapping;
    mar.repeat.set(6, 6);
  }

  // agua bajita: las costas dibujadas y difuminadas en un lienzo encima del mar (turquesa que se va a azul)
  const bajito = useLienzo(
    300,
    400,
    (c) => {
      // tierra en blanco a baja resolución → difuminado a mano (caja 3 pasadas) → turquesa que se va a transparente
      const W = 300, H = 400;
      const px = (x: number) => ((x + 60) * W) / 120, py = (y: number) => ((y + 80) * H) / 160;
      c.fillStyle = "#fff";
      c.beginPath();
      for (const pa of paises)
        for (const poli of pa.anillos) {
          const ext = poli[0];
          if (!ext || ext.length < 3) continue;
          c.moveTo(px(ext[0][0]), py(ext[0][1]));
          for (const q of ext) c.lineTo(px(q[0]), py(q[1]));
          c.closePath();
        }
      c.fill();
      const img = c.getImageData(0, 0, W, H);
      const base = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) base[i] = img.data[i * 4 + 3] / 255;
      const borrosa = (src: Float32Array, rad: number) => {
        let a = src.slice(), b = new Float32Array(W * H);
        for (let pasada = 0; pasada < 3; pasada++) {
          for (let y = 0; y < H; y++) {
            let suma = 0;
            for (let x = -rad; x <= rad; x++) suma += a[y * W + Math.min(W - 1, Math.max(0, x))];
            for (let x = 0; x < W; x++) {
              b[y * W + x] = suma / (2 * rad + 1);
              suma += a[y * W + Math.min(W - 1, x + rad + 1)] - a[y * W + Math.max(0, x - rad)];
            }
          }
          for (let x = 0; x < W; x++) {
            let suma = 0;
            for (let y = -rad; y <= rad; y++) suma += b[Math.min(H - 1, Math.max(0, y)) * W + x];
            for (let y = 0; y < H; y++) {
              a[y * W + x] = suma / (2 * rad + 1);
              suma += b[Math.min(H - 1, y + rad + 1) * W + x] - b[Math.max(0, y - rad) * W + x];
            }
          }
        }
        return a;
      };
      const ancho = borrosa(base, 6), angosto = borrosa(base, 2);
      for (let i = 0; i < W * H; i++) {
        const w = Math.min(1, ancho[i] * 2.3), n = Math.min(1, angosto[i] * 2);
        const al = Math.max(w * 0.78, n * 0.92);
        const k = n; // pegado a la costa: más claro
        img.data[i * 4] = 40 + 70 * k;
        img.data[i * 4 + 1] = 180 + 50 * k;
        img.data[i * 4 + 2] = 205 + 15 * k;
        img.data[i * 4 + 3] = al * 255;
      }
      c.clearRect(0, 0, W, H);
      c.putImageData(img, 0, 0);
    },
    [paises, o.bajito],
  );

  const resaltados = new Map((o.resaltar ?? []).map((r) => [PAISES[r.pais], r]));
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial key={mar ? (mar as any).uuid : "sin-textura"} map={mar} color="#ffffff" roughness={0.65} metalness={0.1} />
      </mesh>
      {bajito && o.bajito !== false ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.005, 0]}>
          <planeGeometry args={[120, 160]} />
          <meshBasicMaterial key={bajito.uuid} map={bajito} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ) : null}
      {paises.map((p, i) => (
        <PaisMalla key={i} p={p} t={t} r={resaltados.get(p.nombre)} colorTierra={o.colorTierra} relieve={o.relieve !== false && !o.colorTierra} />
      ))}
      {(o.marcadores ?? []).map((m, i) => {
        const ll = m.lugar ? LUGARES[m.lugar.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()] : [m.lon!, m.lat!];
        if (!ll) return null;
        const q = proy(ll as [number, number])!;
        return <Marcador key={i} p={[q[0], 0.3, q[1]]} t={t} aparece={m.aparece} nombre={m.nombre} color={m.color} objetivo={m.objetivo} />;
      })}
      {(o.flechas ?? []).map((f, i) => {
        const ll = (x: [number, number] | string) => (typeof x === "string" ? LUGARES[x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()] : x);
        const de = ll(f.de), aa = ll(f.a);
        if (!de || !aa) return null;
        const a = proy(de)!, b = proy(aa)!;
        return <Ruta key={i} de={[a[0], 0.3, a[1]]} a={[b[0], 0.3, b[1]]} t={t} t0={f.t0} t1={f.t1} color={f.color} />;
      })}
      {(o.nombres ?? []).map((n, i) => {
        const p = paises.find((x) => x.nombre === PAISES[n.pais]);
        if (!p) return null;
        const k = (n.aparece === undefined ? 1 : rebote(progreso(t, n.aparece, n.aparece + 0.35))) * (n.desaparece === undefined ? 1 : 1 - progreso(t, n.desaparece, n.desaparece + 0.25));
        if (k <= 0.01) return null;
        const pos = n.pais === "us" ? [p.centro[0] * 0.6, 0.6, p.centro[1] * 0.4 + 3] : [p.centro[0], 0.6, p.caja[3] + 0.5];
        return <Letrero3D key={i} texto={n.texto ?? NOMBRES_ES[n.pais] ?? p.nombre.toUpperCase()} p={pos as V3} alto={0.65} k={k} />;
      })}
      {o.mancha ? (
        <Mancha
          p={paises.find((x) => x.nombre === PAISES[o.mancha!.pais])}
          m={o.mancha}
          t={t}
          origen={(() => {
            const ll = o.mancha!.desde ? LUGARES[o.mancha!.desde.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()] : null;
            if (!ll) return null;
            const q = proy(ll)!;
            return [q[0], q[1]] as [number, number];
          })()}
        />
      ) : null}
    </group>
  );
};

export const NOMBRES_ES: Record<string, string> = {
  do: "REP. DOMINICANA", ht: "HAITÍ", sv: "EL SALVADOR", us: "ESTADOS UNIDOS", ca: "CANADÁ", mx: "MÉXICO", cu: "CUBA", pr: "PUERTO RICO",
  ve: "VENEZUELA", co: "COLOMBIA", es: "ESPAÑA", pa: "PANAMÁ", jm: "JAMAICA", gt: "GUATEMALA", hn: "HONDURAS", ni: "NICARAGUA", cr: "COSTA RICA",
  br: "BRASIL", ar: "ARGENTINA", cl: "CHILE", pe: "PERÚ", ec: "ECUADOR", bo: "BOLIVIA", fr: "FRANCIA", de: "ALEMANIA", it: "ITALIA",
  gb: "REINO UNIDO", ru: "RUSIA", ua: "UCRANIA", cn: "CHINA", il: "ISRAEL", ir: "IRÁN", tt: "TRINIDAD Y TOBAGO", bs: "BAHAMAS",
};

// Terreno con relieve (verde, oliva y café con crestas claras) que se repite sin costura por todo el mapa
let _relieve: { color: THREE.Texture; bump: THREE.Texture } | null = null;
function texturaRelieve() {
  if (_relieve) return _relieve;
  const N = 512;
  const alturas = new Float32Array(N * N);
  const r = azar(12);
  const octavas = [8, 16, 32, 64];
  const pesos = [0.5, 0.27, 0.15, 0.08];
  for (let o = 0; o < octavas.length; o++) {
    const L = octavas[o];
    const rej = Array.from({ length: L * L }, () => r());
    const val = (i: number, j: number) => rej[((j % L) + L) % L * L + (((i % L) + L) % L)];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const fx = (x / N) * L, fy = (y / N) * L;
        const i = Math.floor(fx), j = Math.floor(fy);
        const u = fx - i, v = fy - j;
        const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
        const a = val(i, j) + (val(i + 1, j) - val(i, j)) * su;
        const b = val(i, j + 1) + (val(i + 1, j + 1) - val(i, j + 1)) * su;
        alturas[y * N + x] += (a + (b - a) * sv) * pesos[o];
      }
  }
  const cv = document.createElement("canvas"), cb = document.createElement("canvas");
  cv.width = cv.height = cb.width = cb.height = N;
  const c = cv.getContext("2d")!, c2 = cb.getContext("2d")!;
  const img = c.createImageData(N, N), img2 = c2.createImageData(N, N);
  const verdeBajo = [74, 128, 62], verde = [96, 146, 70], oliva = [138, 140, 78], cafe = [150, 118, 78], cresta = [196, 178, 140];
  const mez = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const h = alturas[y * N + x];
      // relieve: diferencia con el vecino de arriba-izquierda (luz que viene de allá)
      const h2 = alturas[((y + N - 2) % N) * N + ((x + N - 2) % N)];
      const luz = Math.max(-1, Math.min(1, (h - h2) * 9));
      const k = Math.max(0, Math.min(1, (h - 0.3) / 0.45));
      let col = k < 0.35 ? mez(verdeBajo, verde, k / 0.35) : k < 0.6 ? mez(verde, oliva, (k - 0.35) / 0.25) : k < 0.85 ? mez(oliva, cafe, (k - 0.6) / 0.25) : mez(cafe, cresta, (k - 0.85) / 0.15);
      col = col.map((v) => v * (1 + luz * 0.28));
      const q = (y * N + x) * 4;
      img.data[q] = col[0];
      img.data[q + 1] = col[1];
      img.data[q + 2] = col[2];
      img.data[q + 3] = 255;
      const g = Math.max(0, Math.min(255, h * 255));
      img2.data[q] = img2.data[q + 1] = img2.data[q + 2] = g;
      img2.data[q + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  c2.putImageData(img2, 0, 0);
  const color = new THREE.CanvasTexture(cv), bump = new THREE.CanvasTexture(cb);
  color.colorSpace = THREE.SRGBColorSpace;
  for (const tx of [color, bump]) {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(1 / 9, 1 / 9);
  }
  _relieve = { color, bump };
  return _relieve;
}

const PaisMalla: React.FC<{ p: Pais; t: number; r?: { color?: string; bandera?: boolean; aparece?: number; sube?: number; brillo?: boolean; pais: string }; colorTierra?: string; relieve?: boolean }> = ({ p, t, r, colorTierra, relieve }) => {
  const { geo, costa } = useMemo(() => {
    const formas: THREE.Shape[] = [];
    const costa: THREE.BufferGeometry[] = [];
    for (const poli of p.anillos) {
      const [ext, ...huecos] = poli;
      if (ext.length < 4) continue;
      const s = new THREE.Shape(ext.map(([x, y]) => new THREE.Vector2(x, -y)));
      for (const h of huecos) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, -y))));
      formas.push(s);
      costa.push(cinta(ext, 0.035));
      costa.push(cinta(ext, 0.13));
    }
    const geo = new THREE.ExtrudeGeometry(formas, { depth: 0.22, bevelEnabled: false, curveSegments: 1 });
    return { geo, costa };
  }, [p]);
  const tex = useTextura(r?.bandera ? `banderas/${r.pais}.svg` : null);
  const texPais = useMemo(() => {
    if (!tex) return null;
    const c = tex.clone();
    const w = p.caja[2] - p.caja[0], h = p.caja[3] - p.caja[1];
    c.repeat.set(1 / w, 1 / h);
    c.offset.set(-p.caja[0] / w, (p.caja[3]) / h - 0 + 0); // y del shape = -y proyectada
    c.offset.y = p.caja[3] / h;
    c.needsUpdate = true;
    return c;
  }, [tex, p]);
  const kr = r ? (r.aparece === undefined ? 1 : suave(progreso(t, r.aparece, r.aparece + 0.6))) : 0;
  const sube = r?.sube ? rebote(progreso(t, r.sube, r.sube + 0.6)) * 0.5 : 0;
  const base = new THREE.Color(relieve ? "#ffffff" : colorTierra ?? C.tierra);
  const color = r?.color ? base.clone().lerp(new THREE.Color(r.color), kr * (relieve ? 0.8 : 1)) : base;
  const mats = useMemo(() => {
    const rel = relieve ? texturaRelieve() : null;
    const tapa = new THREE.MeshStandardMaterial({ color: color, roughness: 0.92, map: rel?.color ?? null, bumpMap: rel?.bump ?? null, bumpScale: 2.5 });
    const lado = new THREE.MeshStandardMaterial({ color: relieve ? new THREE.Color("#6b5a3e") : color.clone().multiplyScalar(0.6), roughness: 0.9 });
    return [tapa, lado];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color.getHex(), relieve]);
  if (texPais && kr > 0) {
    mats[0].map = texPais;
    mats[0].color.set("#ffffff").lerp(base, 1 - kr);
    mats[0].needsUpdate = true;
  }
  return (
    <group position={[0, sube, 0]}>
      <mesh geometry={geo} rotation-x={-Math.PI / 2} material={mats} />
      {costa.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0.235, 0]}>
          <meshBasicMaterial color={C.costa} transparent opacity={i % 2 === 0 ? 0.7 : 0.2} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {r?.brillo && kr > 0 ? (
        <sprite position={[p.centro[0], 0.6, p.centro[1]]} scale={[(p.caja[2] - p.caja[0]) * 1.8, (p.caja[2] - p.caja[0]) * 1.8, 1]}>
          <spriteMaterial map={texturaBrillo()} color={r.color ?? "#ffffff"} transparent opacity={0.35 * kr} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ) : null}
    </group>
  );
};

// Cinta plana a lo largo de un borde (para la costa que brilla). Simplifica el borde y une las esquinas en inglete.
function cinta(anillo: [number, number][], ancho: number) {
  const pts: [number, number][] = [];
  for (const q of anillo) {
    const u = pts[pts.length - 1];
    if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) > 0.05) pts.push(q);
  }
  if (pts.length < 3) return new THREE.BufferGeometry();
  const n = pts.length;
  const normales = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1;
    const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2];
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    const cos = Math.max(0.35, nx * n2[0] + ny * n2[1]);
    return [(nx / cos) * ancho, (ny / cos) * ancho];
  });
  const pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const [x0, z0] = pts[i], [x1, z1] = pts[k];
    const [ax, az] = normales[i], [bx, bz] = normales[k];
    pos.push(x0 - ax, 0, z0 - az, x0 + ax, 0, z0 + az, x1 + bx, 0, z1 + bz, x0 - ax, 0, z0 - az, x1 + bx, 0, z1 + bz, x1 - bx, 0, z1 - bz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

const Marcador: React.FC<{ p: V3; t: number; aparece?: number; nombre?: string; color?: string; objetivo?: boolean }> = ({ p, t, aparece, nombre, color = "#ffffff", objetivo }) => {
  const k = aparece === undefined ? 1 : rebote(progreso(t, aparece, aparece + 0.4));
  if (k <= 0.01) return null;
  const pulso = ((t - (aparece ?? 0)) * 0.8) % 1;
  return (
    <group position={p} scale={[k, k, k]}>
      <mesh>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <sprite scale={[1.6, 1.6, 1]}>
        <spriteMaterial map={texturaBrillo()} color={color} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.3 + pulso * 1.2, 0.36 + pulso * 1.2, 40]} />
        <meshBasicMaterial color={color} transparent opacity={(1 - pulso) * 0.7} depthWrite={false} />
      </mesh>
      {objetivo ? (
        <group rotation-x={-Math.PI / 2}>
          <mesh>
            <ringGeometry args={[1.0, 1.08, 48]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
          </mesh>
          {[0, 1, 2, 3].map((q) => (
            <mesh key={q} rotation-z={(q * Math.PI) / 2} position={[Math.cos((q * Math.PI) / 2) * 1.25, Math.sin((q * Math.PI) / 2) * 1.25, 0]}>
              <planeGeometry args={[0.5, 0.07]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          ))}
        </group>
      ) : null}
      {nombre ? <Letrero3D texto={nombre} p={[0, 0.9, 0.9]} alto={0.5} k={1} /> : null}
    </group>
  );
};

const Ruta: React.FC<{ de: V3; a: V3; t: number; t0: number; t1: number; color?: string }> = ({ de, a, t, t0, t1, color = "#ffffff" }) => {
  const curva = useMemo(() => {
    const m = new THREE.Vector3((de[0] + a[0]) / 2, Math.hypot(a[0] - de[0], a[2] - de[2]) * 0.35 + 0.5, (de[2] + a[2]) / 2);
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(...de), m, new THREE.Vector3(...a));
  }, [de, a]);
  const geo = useMemo(() => new THREE.TubeGeometry(curva, 80, 0.06, 8, false), [curva]);
  const k = suave(progreso(t, t0, t1));
  if (k <= 0) return null;
  const total = geo.index ? geo.index.count : 0;
  geo.setDrawRange(0, Math.floor(total * k));
  const punta = curva.getPoint(k);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <sprite position={punta.toArray()} scale={[1.4, 1.4, 1]}>
        <spriteMaterial map={texturaBrillo()} color={color} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
};

// Mancha que se esparce dentro de un país (control de pandillas, epidemia, sequía), desde un lugar o desde el oeste
const Mancha: React.FC<{ p?: Pais; m: { color?: string; t0: number; t1: number; cubre?: number; radio?: number }; t: number; origen: [number, number] | null }> = ({ p, m, t, origen }) => {
  const puntos = useMemo(() => {
    if (!p) return [] as { q: V3; o: number }[];
    const out: { q: V3; o: number }[] = [];
    const [x0, y0, x1, y1] = p.caja;
    const anillos = p.anillos.map((poli) => poli[0]);
    const dentro = (x: number, y: number) =>
      anillos.some((anillo) => {
        let c = false;
        for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
          const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
        }
        return c;
      });
    const r = azar(5);
    // puntos cada 0.16 unidades dentro de lo que se ve (no de todo el país)
    const paso = 0.12;
    const ax = Math.max(x0, -12), bx = Math.min(x1, 12), ay = Math.max(y0, -16), by = Math.min(y1, 16);
    for (let x = ax; x <= bx; x += paso)
      for (let y = ay; y <= by; y += paso) {
        const jx = x + (r() - 0.5) * paso, jy = y + (r() - 0.5) * paso;
        if (!dentro(jx, jy)) continue;
        const o = origen ? Math.hypot(jx - origen[0], jy - origen[1]) + r() * 0.5 : jx + r() * 0.6;
        out.push({ q: [jx, 0.26, jy], o });
      }
    out.sort((a, b) => a.o - b.o);
    return out;
  }, [p, origen]);
  const k = suave(progreso(t, m.t0, m.t1)) * (m.cubre ?? 0.75);
  const lim = origen && m.radio ? m.radio : null;
  const vis = useMemo(
    () => puntos.map((x, i) => ({ p: x.q, tam: 0.95, color: m.color ?? "#ff3b30", visible: (lim ? x.o <= lim * k / (m.cubre ?? 0.75) : i < puntos.length * k) ? 1 : 0 })),
    [puntos, k, m.color, lim, m.cubre],
  );
  if (!p) return null;
  return <Brillos puntos={vis} color={m.color ?? "#ff3b30"} />;
};
