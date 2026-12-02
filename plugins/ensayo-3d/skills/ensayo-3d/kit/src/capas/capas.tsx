import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, LETRA, Y_MARCA, Y_SUBTITULO } from "../estilo";
import type { Marca, Palabra } from "../tipos";
import { cifra as fmt, normal, progreso, suave } from "../util";

// ---------------------------------------------------------------- subtítulos tipo karaoke (arriba)

type Trozo = { palabras: (Palabra & { i: number })[]; ini: number; fin: number; lineas: number[][] };

const MAX_LINEA = 24; // letras por línea
const MAX_PALABRAS = 7;

export function trozos(palabras: Palabra[], maxLinea = MAX_LINEA, maxPalabras = MAX_PALABRAS, lineasMax = 2): Trozo[] {
  const out: Trozo[] = [];
  let cur: (Palabra & { i: number })[] = [];
  const cerrar = () => {
    if (!cur.length) return;
    // partir en 1 o 2 líneas parejas
    const total = cur.reduce((s, p) => s + p.t.length + 1, 0);
    const lineas: number[][] = [[]];
    let largo = 0;
    cur.forEach((p, k) => {
      if (lineasMax > 1 && total > maxLinea && largo > total / 2 - 2 && lineas.length === 1) {
        lineas.push([]);
        largo = 0;
      }
      lineas[lineas.length - 1].push(k);
      largo += p.t.length + 1;
    });
    out.push({ palabras: cur, ini: cur[0].ini, fin: cur[cur.length - 1].fin, lineas });
    cur = [];
  };
  palabras.forEach((p, i) => {
    const largo = cur.reduce((s, q) => s + q.t.length + 1, 0) + p.t.length;
    if (cur.length && (largo > (lineasMax > 1 ? maxLinea * 2 - 4 : maxLinea) || cur.length >= maxPalabras)) cerrar();
    cur.push({ ...p, i });
    if (/[.?!:;…»]$/.test(p.t) || (/,$/.test(p.t) && cur.length >= 3)) cerrar();
  });
  cerrar();
  // cada trozo dura hasta que empieza el siguiente (si la pausa es corta)
  for (let k = 0; k < out.length - 1; k++) if (out[k + 1].ini - out[k].fin < 0.6) out[k].fin = out[k + 1].ini;
  return out;
}

const esNumero = (s: string) => /\d/.test(s);

// Subtítulo en cajita oscura translúcida (frases cortas de 2-4 palabras, las claves y cifras en cian).
// Es el estilo por defecto; «karaoke» deja el de antes (palabra por palabra con la cajita azul de selección).
const CIAN = "#3fd4ff";
const SubtitulosCaja: React.FC<{ palabras: Palabra[]; claves?: string[]; hasta: number }> = ({ palabras, claves = [], hasta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const lista = React.useMemo(() => trozos(palabras, 22, 4, 1), [palabras]);
  const clavesN = React.useMemo(() => new Set(claves.flatMap((c) => c.split(/\s+/)).map(normal)), [claves]);
  if (t > hasta) return null;
  const tr = lista.find((x) => t >= x.ini - 0.06 && t < x.fin + 0.2);
  if (!tr) return null;
  const entra = suave(progreso(t, tr.ini - 0.06, tr.ini + 0.1));
  const sale = 1 - progreso(t, tr.fin + 0.05, tr.fin + 0.2);
  const k = Math.min(entra, sale);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: Y_SUBTITULO - 40, display: "flex", justifyContent: "center", opacity: k }}>
      <div
        style={{
          display: "flex",
          gap: "0 13px",
          fontFamily: LETRA,
          fontSize: 47,
          fontWeight: 800,
          lineHeight: 1.12,
          letterSpacing: -0.2,
          padding: "9px 22px 11px",
          borderRadius: 18,
          background: "rgba(16,20,34,0.62)",
          border: "1.5px solid rgba(255,255,255,0.10)",
          boxShadow: "0 8px 26px rgba(0,0,0,0.28)",
          transform: `translateY(${(1 - entra) * 10}px) scale(${0.97 + 0.03 * entra})`,
          maxWidth: 940,
        }}
      >
        {tr.palabras.map((p, i) => {
          const resalte = esNumero(p.t) || clavesN.has(normal(p.t));
          const ya = t >= p.ini - 0.04;
          return (
            <span key={i} style={{ color: resalte ? CIAN : C.blanco, opacity: ya ? 1 : 0.38, textShadow: resalte ? "0 0 18px rgba(63,212,255,0.45)" : "0 2px 6px rgba(0,0,0,0.35)" }}>
              {p.t}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Subtitulos: React.FC<{ palabras: Palabra[]; claves?: string[]; hasta: number; estilo?: "caja" | "karaoke" }> = (props) =>
  (props.estilo ?? "caja") === "caja" ? <SubtitulosCaja {...props} /> : <SubtitulosKaraoke {...props} />;

const SubtitulosKaraoke: React.FC<{ palabras: Palabra[]; claves?: string[]; hasta: number }> = ({ palabras, claves = [], hasta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const lista = React.useMemo(() => trozos(palabras), [palabras]);
  const clavesN = React.useMemo(() => new Set(claves.flatMap((c) => c.split(/\s+/)).map(normal)), [claves]);
  if (t > hasta) return null;
  const tr = lista.find((x) => t >= x.ini - 0.05 && t < x.fin + 0.25);
  if (!tr) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: Y_SUBTITULO - 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {tr.lineas.map((linea, li) => (
        <div key={li} style={{ display: "flex", justifyContent: "center", flexWrap: "nowrap", gap: "0 14px", fontFamily: LETRA, fontSize: 50, lineHeight: 1.18, letterSpacing: -0.3 }}>
          {linea.map((k) => {
            const p = tr.palabras[k];
            if (t < p.ini - 0.03) return <span key={k} style={{ opacity: 0 }}>{p.t}</span>;
            const actual = t < p.fin || k === tr.palabras.length - 1;
            const resalte = esNumero(p.t) || clavesN.has(normal(p.t));
            const entra = suave(progreso(t, p.ini - 0.03, p.ini + 0.08));
            return (
              <span
                key={k}
                style={{
                  position: "relative",
                  fontWeight: actual ? 700 : 500,
                  color: actual ? C.blanco : "rgba(255,255,255,0.52)",
                  opacity: entra,
                  textShadow: "0 2px 10px rgba(0,0,0,0.55)",
                  padding: resalte ? "0 6px" : 0,
                }}
              >
                {resalte ? <Seleccion /> : null}
                {p.t}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// Cajita azul de «seleccionado» alrededor de cifras y palabras clave (la firma del estilo)
const Seleccion: React.FC = () => {
  const esquina = (st: React.CSSProperties) => (
    <span style={{ position: "absolute", width: 8, height: 8, background: "#fff", border: `2px solid ${C.azulResalte}`, borderRadius: 2, ...st }} />
  );
  return (
    <span style={{ position: "absolute", inset: "2px -2px 0px -2px", border: `2.5px solid ${C.azulResalte}`, borderRadius: 3, background: "rgba(77,163,255,0.14)", boxShadow: `0 0 14px rgba(77,163,255,0.45)` }}>
      {esquina({ left: -6, top: -6 })}
      {esquina({ right: -6, top: -6 })}
      {esquina({ left: -6, bottom: -6 })}
      {esquina({ right: -6, bottom: -6 })}
    </span>
  );
};

// ---------------------------------------------------------------- etiqueta (pastilla con nombre)

const ESTILOS_ETIQUETA: Record<string, { borde: string; texto: string; brillo: string }> = {
  normal: { borde: "rgba(255,255,255,0.45)", texto: "#ffffff", brillo: "rgba(0,0,0,0)" },
  rojo: { borde: "#ff5a4f", texto: "#ff7a6f", brillo: "rgba(255,80,70,0.45)" },
  azul: { borde: "#5aa8ff", texto: "#9ccfff", brillo: "rgba(80,160,255,0.45)" },
  dorado: { borde: "#f2c25a", texto: "#ffd987", brillo: "rgba(242,194,90,0.4)" },
  verde: { borde: "#4fd08a", texto: "#8df0b8", brillo: "rgba(79,208,138,0.4)" },
};

export const PastillaEtiqueta: React.FC<{ texto: string; sub?: string; estilo?: string; x: number; y: number; k: number; tam?: number }> = ({ texto, sub, estilo = "normal", x, y, k, tam = 36 }) => {
  const e = ESTILOS_ETIQUETA[estilo] ?? ESTILOS_ETIQUETA.normal;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.75 + 0.25 * k})`, opacity: k, textAlign: "center" }}>
      <div
        style={{
          fontFamily: LETRA,
          fontWeight: 800,
          fontSize: tam,
          color: e.texto,
          padding: "8px 22px",
          borderRadius: 14,
          background: "rgba(12,14,26,0.78)",
          border: `2px solid ${e.borde}`,
          boxShadow: `0 0 22px ${e.brillo}, 0 6px 18px rgba(0,0,0,0.45)`,
          whiteSpace: "nowrap",
          letterSpacing: 0.5,
        }}
      >
        {texto}
        {sub ? <div style={{ fontSize: tam * 0.48, fontWeight: 600, color: "rgba(255,255,255,0.8)", marginTop: 2 }}>{sub}</div> : null}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- cifra que cuenta

export const PastillaCifra: React.FC<{ valor: string; unidad?: string; estilo?: string; x: number; y: number; k: number }> = ({ valor, unidad, estilo = "grande", x, y, k }) => {
  const grande = estilo !== "normal";
  const color = estilo === "azul" ? "#8fd0ff" : C.crema;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * k})`, opacity: Math.min(1, k * 1.4) }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 12,
          fontFamily: LETRA,
          padding: grande ? "10px 30px 12px" : "6px 20px 8px",
          borderRadius: grande ? 26 : 16,
          background: "rgba(16,18,30,0.72)",
          border: "2px solid rgba(255,255,255,0.22)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ fontWeight: 800, fontSize: grande ? 104 : 64, color, letterSpacing: -1, textShadow: `0 0 24px ${estilo === "azul" ? "rgba(120,190,255,0.5)" : "rgba(255,220,160,0.35)"}` }}>{valor}</span>
        {unidad ? <span style={{ fontWeight: 600, fontSize: grande ? 38 : 30, color: estilo === "azul" ? "#8fd0ff" : "rgba(255,255,255,0.85)" }}>{unidad}</span> : null}
      </div>
    </div>
  );
};

export function valorCifra(c: { de?: number; a: number; decimales?: number; prefijo?: string; sufijo?: string; t0?: number; t1?: number }, t: number) {
  const de = c.de ?? c.a;
  const k = c.t0 !== undefined ? suave(progreso(t, c.t0, c.t1 ?? c.t0 + 1.2)) : 1;
  const v = de + (c.a - de) * k;
  const dec = c.decimales ?? 0;
  const redondeado = dec === 0 ? Math.round(v / (Math.abs(c.a - de) > 2000 ? 10 : 1)) * (Math.abs(c.a - de) > 2000 ? 10 : 1) : v;
  return (c.prefijo ?? "") + fmt(k >= 1 ? c.a : redondeado, dec) + (c.sufijo ?? "");
}

// ---------------------------------------------------------------- marca de agua y placa final

export const MarcaAgua: React.FC<{ marca?: Marca; hasta: number }> = ({ marca, hasta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!marca || frame / fps > hasta) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: Y_MARCA - 80, display: "flex", justifyContent: "center", opacity: marca.aguaOpacidad ?? 0.92 }}>
      {marca.logo ? (
        <Img src={staticFile(marca.logo)} style={{ height: 160, filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.5))" }} />
      ) : (
        <div style={{ fontFamily: LETRA, fontWeight: 800, fontSize: 40, color: "#fff", letterSpacing: 4, textShadow: "0 2px 10px rgba(0,0,0,0.6)", alignSelf: "center" }}>{marca.nombre}</div>
      )}
    </div>
  );
};

export const Cierre: React.FC<{ marca?: Marca }> = ({ marca }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const barrido = interpolate(frame, [0, fps * 1.4], [-0.6, 1.4], { extrapolateRight: "clamp" });
  const texto = interpolate(frame, [fps * 0.5, fps * 1.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #141a2e 0%, #06070d 60%, #030306 100%)", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          top: 960 - 520,
          background: `radial-gradient(circle at ${50 + barrido * 30}% 40%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 45%)`,
          filter: "blur(6px)",
        }}
      />
      <div style={{ transform: `scale(${0.85 + 0.15 * k})`, opacity: k, display: "flex", flexDirection: "column", alignItems: "center", gap: 36, marginTop: -80 }}>
        {marca?.logo ? <Img src={staticFile(marca.logo)} style={{ height: 380, filter: "drop-shadow(0 0 40px rgba(255,255,255,0.25))" }} /> : null}
        <div style={{ opacity: texto, textAlign: "center", fontFamily: LETRA }}>
          <div style={{ fontWeight: 800, fontSize: 64, color: "#fff", letterSpacing: 3 }}>{marca?.nombre ?? ""}</div>
          {marca?.lema ? <div style={{ fontWeight: 500, fontSize: 30, color: "rgba(255,255,255,0.7)", letterSpacing: 2, marginTop: 8 }}>{marca.lema}</div> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Fuentes: React.FC = () => (
  <style>{`
    @font-face { font-family: Montserrat; font-weight: 500; src: url(${staticFile("fuentes/montserrat-latin-500-normal.woff2")}) format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212; }
    @font-face { font-family: Montserrat; font-weight: 600; src: url(${staticFile("fuentes/montserrat-latin-600-normal.woff2")}) format('woff2'); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
    @font-face { font-family: Montserrat; font-weight: 700; src: url(${staticFile("fuentes/montserrat-latin-700-normal.woff2")}) format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122; }
    @font-face { font-family: Montserrat; font-weight: 800; src: url(${staticFile("fuentes/montserrat-latin-800-normal.woff2")}) format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122; }
    @font-face { font-family: Montserrat; font-weight: 500; src: url(${staticFile("fuentes/montserrat-latin-ext-500-normal.woff2")}) format('woff2'); unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
    @font-face { font-family: Montserrat; font-weight: 700; src: url(${staticFile("fuentes/montserrat-latin-ext-700-normal.woff2")}) format('woff2'); unicode-range: U+0100-02AF, U+1E00-1E9F; }
    @font-face { font-family: Montserrat; font-weight: 800; src: url(${staticFile("fuentes/montserrat-latin-ext-800-normal.woff2")}) format('woff2'); unicode-range: U+0100-02AF, U+1E00-1E9F; }
  `}</style>
);

// Viñeta suave: oscurece un poco las orillas y le da el acabado de cine de la referencia
export const Vineta: React.FC<{ fuerza?: number }> = ({ fuerza = 0.42 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 78% 62% at 50% 46%, rgba(0,0,0,0) 55%, rgba(0,0,0,${fuerza * 0.55}) 82%, rgba(0,0,0,${fuerza}) 100%)`,
    }}
  />
);
