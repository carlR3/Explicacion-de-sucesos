import React, { useMemo } from "react";
import * as THREE from "three";
import { Ambiente, C } from "../estilo";
import { ConoLuz, Halo, Brillos, CharcoLuz } from "../mundos/base";
import { azar, cifra, mezclaV, progreso, rebote, suave, texturaBrillo, texturaSombra, useLienzo, useTextura, V3 } from "../util";
import { Letrero3D, Rotulo } from "./letrero";

type Base = { en?: V3; escala?: number; mira?: number; t: number; k?: number; a?: Ambiente };

// Posición de algo que se mueve por una ruta (desde → hasta entre t0 y t1)
function enRuta(p: Base & { ruta?: { desde: V3; hasta: V3; t0: number; t1: number } }) {
  if (!p.ruta) return { pos: p.en ?? [0, 0, 0], rumbo: p.mira ?? 0, k: 1 };
  const k = suave(progreso(p.t, p.ruta.t0, p.ruta.t1));
  const pos = mezclaV(p.ruta.desde, p.ruta.hasta, k);
  const rumbo = p.mira ?? Math.atan2(p.ruta.hasta[0] - p.ruta.desde[0], p.ruta.hasta[2] - p.ruta.desde[2]);
  return { pos, rumbo, k };
}

const Sombra: React.FC<{ tam: number; y?: number; fuerza?: number }> = ({ tam, y = 0.02, fuerza = 1 }) => (
  <mesh rotation-x={-Math.PI / 2} position={[0, y, 0]}>
    <planeGeometry args={[tam, tam]} />
    <meshBasicMaterial map={texturaSombra()} transparent opacity={fuerza} depthWrite={false} />
  </mesh>
);

// ---------------------------------------------------------------- vehículos

export const Helicoptero: React.FC<Base & { ruta?: any; color?: string; foco?: boolean; bandera?: string }> = (p) => {
  const { pos, rumbo } = enRuta(p);
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const color = p.color ?? "#3e4a2c";
  const mat = <meshStandardMaterial color={color} roughness={0.55} metalness={0.15} />;
  const aspa = p.t * 40;
  return (
    <group position={pos} rotation-y={rumbo} scale={[esc, esc, esc]}>
      <group rotation-x={0.05}>
        {/* cuerpo acostado a lo largo (la nariz mira a +z) */}
        <mesh rotation-x={Math.PI / 2} scale={[1, 1, 0.92]}>
          <capsuleGeometry args={[0.72, 1.5, 8, 16]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.12, 1.05]} scale={[0.95, 0.85, 1]}>
          <sphereGeometry args={[0.62, 20, 14]} />
          <meshStandardMaterial color="#1b2632" metalness={0.6} roughness={0.12} />
        </mesh>
        <mesh position={[0, 0.3, -2.0]} rotation-x={Math.PI / 2 + 0.06}>
          <cylinderGeometry args={[0.14, 0.3, 2.6, 10]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.75, -3.25]} rotation-x={-0.25}>
          <boxGeometry args={[0.08, 0.95, 0.55]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.42, -3.1]}>
          <boxGeometry args={[1.0, 0.06, 0.32]} />
          {mat}
        </mesh>
        <group position={[0.1, 0.8, -3.35]} rotation-x={aspa * 1.4}>
          <mesh>
            <boxGeometry args={[0.02, 1.0, 0.09]} />
            <meshStandardMaterial color="#202020" transparent opacity={0.6} />
          </mesh>
        </group>
        {[-0.55, 0.55].map((x) => (
          <group key={x}>
            <mesh position={[x, -0.95, 0.1]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.05, 0.05, 2.6, 6]} />
              <meshStandardMaterial color="#1e1e1e" />
            </mesh>
            {[-0.6, 0.7].map((z) => (
              <mesh key={z} position={[x * 0.85, -0.7, z]} rotation-z={x > 0 ? -0.3 : 0.3}>
                <cylinderGeometry args={[0.035, 0.035, 0.5, 6]} />
                <meshStandardMaterial color="#1e1e1e" />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.18, 0.28, 0.3, 10]} />
          {mat}
        </mesh>
        <group position={[0, 1.0, 0]} rotation-y={aspa}>
          {[0, 1, 2, 3].map((q) => (
            <mesh key={q} rotation-y={(q * Math.PI) / 2}>
              <boxGeometry args={[0.16, 0.025, 5.2]} />
              <meshStandardMaterial color="#151515" transparent opacity={0.55} depthWrite={false} />
            </mesh>
          ))}
          <mesh>
            <cylinderGeometry args={[2.6, 2.6, 0.01, 40]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        </group>
      </group>
      {p.foco ? <ConoLuz desde={[0, -0.6, 0.6]} hacia={[0, -pos[1] + 0.1, 3]} radio={2.6} color="#fff3d6" fuerza={0.2} /> : null}
      {p.foco ? <Halo p={[0, -0.6, 0.7]} tam={1.6} color="#ffffff" fuerza={0.9} /> : null}
    </group>
  );
};

export const Blindado: React.FC<Base & { ruta?: any; color?: string; bandera?: string; luces?: boolean; faros?: boolean; torreta?: boolean; quemado?: boolean }> = (p) => {
  const { pos, rumbo } = enRuta(p);
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const color = p.quemado ? "#2a2522" : p.color ?? "#56633a";
  const oscuro = new THREE.Color(color).multiplyScalar(0.72).getStyle();
  const tex = useTextura(p.bandera ? `banderas/${p.bandera}.svg` : null);
  const giro = p.ruta ? p.t * 6 : 0;
  const traqueteo = p.ruta ? Math.sin(p.t * 17) * 0.015 : 0;
  return (
    <group position={pos} rotation-y={rumbo} scale={[esc, esc, esc]}>
      <Sombra tam={5} />
      <group position-y={traqueteo}>
        {/* casco: cuerpo bajo, cabina y capó en rampa */}
        <mesh position={[0, 1.15, -0.25]}>
          <boxGeometry args={[2.3, 1.2, 3.7]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.18, 1.85]} rotation-x={-0.32}>
          <boxGeometry args={[2.2, 0.9, 1.0]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.05, -0.55]}>
          <boxGeometry args={[2.05, 0.75, 2.7]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
        {/* parabrisas y ventanillas */}
        <mesh position={[0, 2.08, 0.81]} rotation-x={-0.25}>
          <boxGeometry args={[1.8, 0.5, 0.05]} />
          <meshStandardMaterial color="#1a222c" metalness={0.5} roughness={0.15} />
        </mesh>
        {[-1.03, 1.03].map((x) =>
          [-1.2, -0.2].map((z) => (
            <mesh key={`v${x}${z}`} position={[x, 2.1, z]}>
              <boxGeometry args={[0.04, 0.35, 0.6]} />
              <meshStandardMaterial color="#1a222c" metalness={0.5} roughness={0.15} />
            </mesh>
          )),
        )}
        {/* defensa, faja oscura y escotilla */}
        <mesh position={[0, 0.72, 2.3]}>
          <boxGeometry args={[2.35, 0.3, 0.25]} />
          <meshStandardMaterial color={oscuro} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.58, -0.2]}>
          <boxGeometry args={[2.36, 0.12, 4.4]} />
          <meshStandardMaterial color={oscuro} roughness={0.8} />
        </mesh>
        {p.torreta !== false ? (
          <group position={[0, 2.5, -0.8]}>
            <mesh>
              <cylinderGeometry args={[0.45, 0.55, 0.32, 14]} />
              <meshStandardMaterial color={oscuro} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.1, 0.75]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.05, 0.06, 1.2, 8]} />
              <meshStandardMaterial color="#1b1b1b" roughness={0.5} />
            </mesh>
          </group>
        ) : null}
      </group>
      {/* ruedas con rin */}
      {[-1.18, 1.18].flatMap((x) =>
        [-1.45, 0.05, 1.45].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.55, z]} rotation-x={giro}>
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.55, 0.55, 0.38, 18]} />
              <meshStandardMaterial color="#161616" roughness={0.95} />
            </mesh>
            <mesh rotation-z={Math.PI / 2} position={[x > 0 ? 0.2 : -0.2, 0, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.02, 12]} />
              <meshStandardMaterial color={oscuro} roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
      {tex ? (
        <mesh position={[1.161, 1.35, -0.4]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[0.9, 0.6]} />
          <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} />
        </mesh>
      ) : null}
      {p.luces !== false && !p.quemado ? (
        <>
          <Halo p={[-0.75, 1.05, 2.45]} tam={p.faros ? 2.4 : 1.4} color="#fff2c8" fuerza={p.faros ? 0.95 : 0.9} />
          <Halo p={[0.75, 1.05, 2.45]} tam={p.faros ? 2.4 : 1.4} color="#fff2c8" fuerza={p.faros ? 0.95 : 0.9} />
          {p.faros ? (
            <>
              <Halo p={[-0.75, 1.05, 2.5]} tam={0.9} color="#ffffff" fuerza={1} />
              <Halo p={[0.75, 1.05, 2.5]} tam={0.9} color="#ffffff" fuerza={1} />
              <CharcoLuz p={[0, 0.03, 6]} tam={9} color="#ffe6b0" fuerza={0.5} />
            </>
          ) : null}
        </>
      ) : null}
    </group>
  );
};

export const Avion: React.FC<Base & { ruta?: any; rampa?: boolean; luzAdentro?: boolean; vuela?: boolean; color?: string }> = (p) => {
  const { pos, rumbo } = enRuta(p);
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const color = p.color ?? "#6f7884";
  const helice = p.t * 50;
  return (
    <group position={pos} rotation-y={rumbo} scale={[esc, esc, esc]}>
      {!p.vuela ? <Sombra tam={16} fuerza={0.8} /> : null}
      <mesh position={[0, 2.2, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[1.35, 1.35, 12, 20]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.2, 6.0]} scale={[1, 1, 1.2]}>
        <sphereGeometry args={[1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.2, 0.5]}>
        <boxGeometry args={[17, 0.18, 2.4]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {[-6, -3, 3, 6].map((x) => (
        <group key={x} position={[x, 2.95, 1.6]}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.35, 0.35, 1.6, 12]} />
            <meshStandardMaterial color="#4a525c" />
          </mesh>
          <group position={[0, 0, 0.85]} rotation-z={helice}>
            {[0, 1, 2, 3].map((q) => (
              <mesh key={q} rotation-z={(q * Math.PI) / 2}>
                <boxGeometry args={[0.12, 1.5, 0.04]} />
                <meshStandardMaterial color="#1a1a1a" transparent opacity={0.75} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      <mesh position={[0, 3.0, -6.3]} rotation-x={-0.35}>
        <boxGeometry args={[0.25, 3.6, 2]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 3.2, -6.6]}>
        <boxGeometry args={[7, 0.14, 1.5]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {p.rampa !== false ? (
        <group>
          <mesh position={[0, 0.6, -7.6]} rotation-x={-0.42}>
            <boxGeometry args={[2.4, 0.12, 3.4]} />
            <meshStandardMaterial color="#9aa2ac" roughness={0.6} />
          </mesh>
          <mesh position={[0, 2.2, -5.98]}>
            <circleGeometry args={[1.25, 24]} />
            <meshBasicMaterial color={p.luzAdentro === false ? "#1a1a20" : "#ffe4b0"} toneMapped={false} />
          </mesh>
          {p.luzAdentro !== false ? <Halo p={[0, 2.2, -6.4]} tam={6} color="#ffd9a0" fuerza={0.7} /> : null}
        </group>
      ) : null}
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 0.45, 0.5]}>
          <cylinderGeometry args={[0.45, 0.45, 0.4, 14]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- calendario que pasa hojas

const DIAS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
const MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

const HojaCalendario: React.FC<{ fecha: string; rotX: number }> = ({ fecha, rotX }) => {
  // fecha: "2015-08-14" (el día de la semana se calcula solo)
  const d = new Date(fecha + "T12:00:00");
  const tex = useLienzo(600, 760, (c) => {
    c.fillStyle = "#f5f1ea";
    c.fillRect(0, 0, 600, 760);
    c.fillStyle = "#c8362f";
    c.fillRect(0, 0, 600, 170);
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.font = "800 60px Montserrat";
    c.fillText(`${MESES[d.getMonth()]} ${d.getFullYear()}`, 300, 112);
    c.fillStyle = "#1a1a1a";
    c.font = "800 330px Montserrat";
    c.fillText(String(d.getDate()), 300, 520);
    c.fillStyle = "#c8362f";
    c.font = "800 70px Montserrat";
    c.fillText(DIAS[d.getDay()], 300, 670);
    c.fillStyle = "rgba(0,0,0,0.08)";
    c.fillRect(0, 170, 600, 8);
  }, [fecha]);
  if (!tex) return null;
  return (
    <group position={[0, 1.9, 0.02]} rotation-x={rotX}>
      <mesh position={[0, -1.9, 0]}>
        <planeGeometry args={[3, 3.8]} />
        <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
};

export const Calendario: React.FC<Base & { fechas: string[]; cambios?: number[] }> = (p) => {
  // fechas[0] está al principio; en cambios[i] pasa a fechas[i+1]
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const cambios = p.cambios ?? [];
  let actual = 0;
  cambios.forEach((c, i) => {
    if (p.t >= c) actual = i + 1;
  });
  actual = Math.min(actual, p.fechas.length - 1);
  const volteando = cambios.map((c, i) => ({ i, k: progreso(p.t, c, c + 0.45) })).filter((x) => x.k > 0 && x.k < 1);
  return (
    <group position={p.en ?? [0, 2.5, 0]} rotation-y={p.mira ?? 0} scale={[esc, esc, esc]}>
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[3.3, 4.1, 0.12]} />
        <meshStandardMaterial color="#8a1f1a" roughness={0.6} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 2.0, 0.05]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.12, 0.03, 8, 16]} />
          <meshStandardMaterial color="#cfcfd6" metalness={0.7} />
        </mesh>
      ))}
      <HojaCalendario fecha={p.fechas[actual]} rotX={0} />
      {volteando.map((v) => (
        <HojaCalendario key={v.i} fecha={p.fechas[v.i]} rotX={-suave(v.k) * Math.PI * 0.95} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- balanza dorada que compara dos cosas

export const Balanza: React.FC<Base & { izq: { pais?: string; valor: number; texto?: string; velas?: number }; der: { pais?: string; valor: number; texto?: string; velas?: number }; t0?: number }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const dif = p.izq.valor - p.der.valor;
  const maxV = Math.max(Math.abs(p.izq.valor), Math.abs(p.der.valor), 0.001);
  const kInc = p.t0 !== undefined ? rebote(progreso(p.t, p.t0, p.t0 + 1.2)) : 1;
  const ang = (-dif / maxV) * 0.32 * kInc;
  const oro = <meshStandardMaterial color={C.dorado} metalness={0.85} roughness={0.28} />;
  const plato = (lado: -1 | 1, d: typeof p.izq) => {
    const x = lado * 2.3;
    const y = 4.2 + Math.sin(ang) * x;
    return (
      <group position={[x * Math.cos(ang), y, 0]}>
        {[0, 1, 2].map((q) => {
          const a = (q / 3) * Math.PI * 2;
          const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 0.85, -1.5, Math.sin(a) * 0.85)]);
          return <primitive key={q} object={new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#e8c35a" }))} />;
        })}
        <mesh position={[0, -1.55, 0]}>
          <cylinderGeometry args={[1.05, 0.85, 0.16, 32]} />
          {oro}
        </mesh>
        {d.pais ? <BanderitaPlato pais={d.pais} /> : null}
        {d.velas ? <VelitasPlato n={d.velas} t={p.t} /> : null}
        <Letrero3D texto={d.texto ?? cifra(d.valor, d.valor % 1 ? 1 : 0)} p={[0, -2.35, 0.6]} alto={0.55} />
      </group>
    );
  };
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[1.2, 1.4, 0.2, 32]} />
        {oro}
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.09, 0.12, 4.2, 12]} />
        {oro}
      </mesh>
      <group position={[0, 4.25, 0]} rotation-z={ang}>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 4.8, 10]} />
          {oro}
        </mesh>
      </group>
      <mesh position={[0, 4.45, 0]}>
        <sphereGeometry args={[0.18, 16, 12]} />
        {oro}
      </mesh>
      {plato(-1, p.izq)}
      {plato(1, p.der)}
    </group>
  );
};

const BanderitaPlato: React.FC<{ pais: string }> = ({ pais }) => {
  const tex = useTextura(`banderas/${pais}.svg`);
  if (!tex) return null;
  return (
    <group position={[0, -1.45, 0]}>
      <mesh position={[0, 0.55, -0.2]}>
        <planeGeometry args={[0.95, 0.63]} />
        <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const VelitasPlato: React.FC<{ n: number; t: number }> = ({ n, t }) => {
  const pts = useMemo(() => {
    const r = azar(n * 7);
    return Array.from({ length: n }, () => [(r() - 0.5) * 1.2, -1.3, (r() - 0.5) * 1.0] as V3);
  }, [n]);
  return (
    <group>
      {pts.map((q, i) => (
        <mesh key={i} position={q}>
          <cylinderGeometry args={[0.05, 0.05, 0.3, 8]} />
          <meshStandardMaterial color="#f1e7d2" emissive="#6a4318" />
        </mesh>
      ))}
      <Brillos puntos={pts.map((q) => ({ p: [q[0], q[1] + 0.22, q[2]] as V3, tam: 0.5 }))} tiempo={t} parpadeo={1} />
    </group>
  );
};

// ---------------------------------------------------------------- barras de cristal que se llenan (gráfica de barras en 3D)

export const Barras: React.FC<Base & { barras: { valor: number; color?: string; texto?: string; pais?: string }[]; maximo?: number; alto?: number; t0?: number; t1?: number; meta?: { valor: number; texto?: string } }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const alto = p.alto ?? 6;
  const maximo = p.maximo ?? Math.max(...p.barras.map((b) => b.valor));
  const sep = 2.0;
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      {p.barras.map((b, i) => {
        const x = (i - (p.barras.length - 1) / 2) * sep;
        const k = p.t0 !== undefined ? suave(progreso(p.t, p.t0 + i * 0.15, (p.t1 ?? p.t0 + 1.5) + i * 0.15)) : 1;
        const h = Math.max(0.01, (b.valor / maximo) * alto * k);
        const color = b.color ?? C.azul;
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, alto / 2, 0]}>
              <cylinderGeometry args={[0.72, 0.72, alto, 32, 1, true]} />
              <meshStandardMaterial color="#cfe6ff" transparent opacity={0.16} roughness={0.1} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.66, 0.66, h, 32]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
            </mesh>
            <Halo p={[0, h, 0]} tam={2.4} color={color} fuerza={0.35} />
            <Letrero3D texto={b.texto ?? cifra(b.valor * k)} p={[0, -0.7, 0.9]} alto={0.55} />
          </group>
        );
      })}
      {p.meta ? (
        <group position={[0, (p.meta.valor / maximo) * alto, 0]}>
          <mesh>
            <boxGeometry args={[p.barras.length * sep + 0.6, 0.05, 0.05]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          {p.meta.texto ? <Letrero3D texto={p.meta.texto} p={[-(p.barras.length * sep) / 2 - 0.2, 0.45, 0]} alto={0.42} estilo="claro" /> : null}
        </group>
      ) : null}
    </group>
  );
};

// Bloques de piedra con un número (para comparar dos o tres países o cosas)
export const Bloques: React.FC<Base & { bloques: { valor: string; titulo?: string; sub?: string; pais?: string; velas?: number }[] }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      {p.bloques.map((b, i) => (
        <Bloque key={i} b={b} x={(i - (p.bloques.length - 1) / 2) * 2.6} t={p.t} />
      ))}
    </group>
  );
};

const Bloque: React.FC<{ b: { valor: string; titulo?: string; sub?: string; pais?: string; velas?: number }; x: number; t: number }> = ({ b, x, t }) => {
  const tex = useLienzo(512, 400, (c) => {
    c.fillStyle = "#5c5d66";
    c.fillRect(0, 0, 512, 400);
    const r = azar(3);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},0.04)`;
      c.fillRect(r() * 512, r() * 400, 4 + r() * 20, 2 + r() * 8);
    }
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    if (b.titulo) {
      c.font = "700 46px Montserrat";
      c.fillText(b.titulo.toUpperCase(), 256, 90);
    }
    c.font = "800 150px Montserrat";
    c.fillText(b.valor, 256, 250);
    if (b.sub) {
      c.font = "600 34px Montserrat";
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.fillText(b.sub.toUpperCase(), 256, 330);
    }
  }, [b.valor, b.titulo, b.sub]);
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[2.2, 1.8, 1.6]} />
        <meshStandardMaterial color="#55565f" roughness={0.9} />
      </mesh>
      {tex ? (
        <mesh position={[0, 0.9, 0.81]}>
          <planeGeometry args={[2.2, 1.72]} />
          <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} roughness={0.9} />
        </mesh>
      ) : null}
      {b.pais ? <BanderaChica pais={b.pais} p={[-0.3, 1.8, 0]} /> : null}
      {b.velas ? <VelitasPlato n={b.velas} t={t} /> : null}
    </group>
  );
};

const BanderaChica: React.FC<{ pais: string; p: V3 }> = ({ pais, p }) => {
  const tex = useTextura(`banderas/${pais}.svg`);
  return (
    <group position={p}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.8, 6]} />
        <meshStandardMaterial color="#ddd" metalness={0.6} />
      </mesh>
      {tex ? (
        <mesh position={[0.5, 1.45, 0]}>
          <planeGeometry args={[1.0, 0.66]} />
          <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- dinero (pacas de billetes que crecen)

export const Dinero: React.FC<Base & { pacas: number; t0?: number; t1?: number; ancho?: number; color?: string }> = (p) => {
  const n = Math.max(1, Math.round(p.pacas));
  const ancho = p.ancho ?? Math.ceil(Math.sqrt(n));
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const billete = useLienzo(512, 220, (c) => {
    c.fillStyle = p.color ?? "#5f9a5a";
    c.fillRect(0, 0, 512, 220);
    c.strokeStyle = "rgba(255,255,255,0.35)";
    c.lineWidth = 8;
    c.strokeRect(14, 14, 484, 192);
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.beginPath();
    c.arc(256, 110, 60, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.6)";
    c.font = "800 70px Montserrat";
    c.fillText("$", 236, 136);
  }, [p.color]);
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      {Array.from({ length: n }).map((_, i) => {
        const x = (i % ancho) - (ancho - 1) / 2, z = -Math.floor(i / ancho);
        const k = p.t0 !== undefined ? rebote(progreso(p.t, p.t0 + ((p.t1 ?? p.t0 + 1.5) - p.t0) * (i / n), p.t0 + ((p.t1 ?? p.t0 + 1.5) - p.t0) * (i / n) + 0.3)) : 1;
        if (k <= 0.01) return null;
        return (
          <group key={i} position={[x * 1.15, 0, z * 0.62]} scale={[k, k, k]}>
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[1.0, 0.5, 0.45]} />
              <meshStandardMaterial color="#9fc79a" roughness={0.8} />
            </mesh>
            {billete ? (
              <mesh position={[0, 0.505, 0]} rotation-x={-Math.PI / 2}>
                <planeGeometry args={[1.0, 0.45]} />
                <meshStandardMaterial key={billete ? (billete as any).uuid : "sin-textura"} map={billete} />
              </mesh>
            ) : null}
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[0.18, 0.51, 0.46]} />
              <meshStandardMaterial color="#d8c27a" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- urna de votación (se llena de papeletas)

export const Urna: React.FC<Base & { llena?: number; t0?: number; t1?: number; bandera?: string; papeletas?: boolean; tapa?: string }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const tex = useTextura(p.bandera ? `banderas/${p.bandera}.svg` : null);
  const k = p.t0 !== undefined ? suave(progreso(p.t, p.t0, p.t1 ?? p.t0 + 2)) : 1;
  const llena = (p.llena ?? 0.7) * k;
  const papelitos = useMemo(() => {
    const r = azar(17);
    return Array.from({ length: 220 }, () => ({ x: (r() - 0.5) * 1.8, y: r(), z: (r() - 0.5) * 1.3, rx: r() * 3, rz: r() * 3 }));
  }, []);
  const caen = p.papeletas !== false;
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      <Sombra tam={4} />
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[2.1, 2.2, 1.6]} />
        <meshStandardMaterial color="#dfefff" transparent opacity={0.22} roughness={0.05} depthWrite={false} />
      </mesh>
      {papelitos.filter((q) => q.y < llena).map((q, i) => (
        <mesh key={i} position={[q.x, 0.08 + q.y * 2.0, q.z]} rotation={[q.rx, 0, q.rz]}>
          <planeGeometry args={[0.32, 0.22]} />
          <meshStandardMaterial color="#f4f4f4" side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 2.26, 0]}>
        <boxGeometry args={[2.2, 0.14, 1.7]} />
        <meshStandardMaterial color={p.tapa ?? "#2453b8"} roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.34, 0]}>
        <boxGeometry args={[1.0, 0.03, 0.12]} />
        <meshStandardMaterial color="#0a0f1e" />
      </mesh>
      {tex ? (
        <mesh position={[0, 1.2, 0.81]}>
          <planeGeometry args={[0.9, 0.6]} />
          <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} />
        </mesh>
      ) : null}
      {caen
        ? [0, 1, 2].map((q) => {
            const f = ((p.t * 0.9 + q / 3) % 1);
            return (
              <mesh key={q} position={[Math.sin(q * 4) * 0.3, 4.2 - f * 1.8, 0]} rotation={[f * 4, q, f * 2]}>
                <planeGeometry args={[0.36, 0.24]} />
                <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

// ---------------------------------------------------------------- documento sobre la mesa (expediente, contrato, hoja de vida)

export const Documento: React.FC<Base & { titulo: string; campos?: [string, string][]; sello?: { texto: string; t: number; color?: string }; foto?: boolean; rot?: number; franja?: string }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const tex = useLienzo(800, 1040, (c) => {
    c.fillStyle = "#f3efe6";
    c.fillRect(0, 0, 800, 1040);
    c.fillStyle = p.franja ?? "#2f5fb8";
    c.fillRect(0, 0, 800, 22);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 22, 800, 10);
    c.fillStyle = p.franja ?? "#2f5fb8";
    c.fillRect(0, 32, 800, 10);
    c.fillStyle = "#1d2230";
    c.font = "800 52px Montserrat";
    c.fillText(p.titulo.toUpperCase(), 60, 130);
    let y = 210;
    if (p.foto !== false) {
      c.fillStyle = "#c9c6bd";
      c.fillRect(60, 170, 200, 240);
      c.fillStyle = "#2a2b33";
      c.beginPath();
      c.arc(160, 270, 52, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(160, 410, 95, 80, 0, Math.PI, 0);
      c.fill();
    }
    for (const [k, v] of p.campos ?? []) {
      c.fillStyle = "#4a4f5c";
      c.font = "700 30px Montserrat";
      c.fillText(k.toUpperCase() + ":", p.foto !== false ? 300 : 60, y);
      c.fillStyle = "#1d2230";
      c.font = "800 34px Montserrat";
      c.fillText(v.toUpperCase(), (p.foto !== false ? 300 : 60) + c.measureText(k.toUpperCase() + ":  ").width * 0.9, y);
      y += 64;
    }
    c.fillStyle = "rgba(40,45,60,0.25)";
    for (let i = 0; i < 9; i++) c.fillRect(60, 520 + i * 48, 560 + ((i * 37) % 120), 14);
  }, [p.titulo, JSON.stringify(p.campos), p.foto, p.franja]);
  const s = p.sello;
  const ks = s ? progreso(p.t, s.t, s.t + 0.25) : 0;
  return (
    <group position={p.en ?? [0, 0.02, 0]} rotation={[-Math.PI / 2, 0, p.rot ?? 0]} scale={[esc, esc, esc]}>
      <mesh position={[0.06, -0.06, -0.01]}>
        <planeGeometry args={[3.1, 4.0]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} />
      </mesh>
      {tex ? (
        <mesh>
          <planeGeometry args={[3, 3.9]} />
          <meshStandardMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} roughness={0.95} />
        </mesh>
      ) : null}
      {s && ks > 0 ? <Sello texto={s.texto} color={s.color ?? "#c8362f"} k={ks} /> : null}
    </group>
  );
};

const Sello: React.FC<{ texto: string; color: string; k: number }> = ({ texto, color, k }) => {
  const tex = useLienzo(900, 300, (c) => {
    c.clearRect(0, 0, 900, 300);
    c.strokeStyle = color;
    c.lineWidth = 16;
    c.strokeRect(20, 30, 860, 240);
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    let tam = 150;
    c.font = `800 ${tam}px Montserrat`;
    while (c.measureText(texto).width > 800) {
      tam -= 6;
      c.font = `800 ${tam}px Montserrat`;
    }
    c.fillText(texto.toUpperCase(), 450, 158);
    c.globalCompositeOperation = "destination-out";
    const r = azar(2);
    for (let i = 0; i < 500; i++) c.fillRect(r() * 900, r() * 300, 2 + r() * 5, 2 + r() * 5);
  }, [texto, color]);
  if (!tex) return null;
  const esc = 1.6 - 0.6 * k;
  return (
    <mesh position={[0.3, -0.6, 0.02]} rotation-z={0.22} scale={[esc, esc, 1]}>
      <planeGeometry args={[2.6, 0.87]} />
      <meshBasicMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} transparent opacity={0.92 * Math.min(1, k * 2)} depthWrite={false} />
    </mesh>
  );
};

// ---------------------------------------------------------------- edificios

// Edificio de gobierno con columnas y cúpula (palacio, congreso, tribunal)
export const Edificio: React.FC<Base & { color?: string; cupula?: boolean; nombre?: string; luces?: boolean }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const color = p.color ?? "#e8dcc4";
  return (
    <group position={p.en ?? [0, 0, -10]} rotation-y={p.mira ?? 0} scale={[esc, esc, esc]}>
      {[0, 1, 2].map((q) => (
        <mesh key={q} position={[0, 0.15 + q * 0.3, 3.4 - q * 0.35]}>
          <boxGeometry args={[12 - q * 0.6, 0.3, 1.2]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[14, 5.6, 5]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-4.9 + i * 1.4, 3.3, 2.75]}>
          <cylinderGeometry args={[0.28, 0.32, 5.0, 14]} />
          <meshStandardMaterial color="#f3ead8" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 6.3, 2.6]} rotation-x={0}>
        <boxGeometry args={[12, 0.6, 1.2]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 7.3, 2.7]} rotation-z={Math.PI / 4} scale={[1, 0.35, 1]}>
        <boxGeometry args={[5.6, 5.6, 0.8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {p.cupula !== false ? (
        <group position={[0, 6.0, -0.5]}>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[2.4, 2.4, 2, 24]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <sphereGeometry args={[2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#c9d3d8" metalness={0.3} roughness={0.5} />
          </mesh>
        </group>
      ) : null}
      {p.nombre ? <Rotulo texto={p.nombre} p={[0, 6.3, 3.25]} ancho={6} color="#2a2a2a" /> : null}
      {p.luces ? <Halo p={[0, 4, 5]} tam={18} color="#ffd9a0" fuerza={0.25} /> : null}
    </group>
  );
};

// Cárcel: reja con gente detrás (de frente) o complejo de pabellones (desde el aire)
export const Carcel: React.FC<Base & { vista?: "reja" | "complejo"; letrero?: string; presos?: number; pabellones?: number; nombre?: string }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  if ((p.vista ?? "reja") === "reja") {
    return (
      <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
        <mesh position={[0, 2.6, -1.2]}>
          <boxGeometry args={[9, 5.2, 0.2]} />
          <meshStandardMaterial color="#3a3f4a" roughness={0.9} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -0.3]}>
          <planeGeometry args={[9, 2]} />
          <meshStandardMaterial color="#52565e" />
        </mesh>
        {Array.from({ length: 22 }).map((_, i) => (
          <mesh key={i} position={[-4.2 + i * 0.4, 2.3, 0.2]}>
            <cylinderGeometry args={[0.045, 0.045, 4.6, 8]} />
            <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {[0.3, 4.5].map((y) => (
          <mesh key={y} position={[0, y, 0.2]}>
            <boxGeometry args={[9, 0.12, 0.12]} />
            <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {p.letrero ? <Rotulo texto={p.letrero} p={[0, 4.95, 0.3]} ancho={3.2} color="#ffffff" fondo="#c0302a" /> : null}
        <Halo p={[0, 4.8, -0.5]} tam={6} color="#cfe0ff" fuerza={0.45} />
      </group>
    );
  }
  const n = p.pabellones ?? 24;
  const cols = 6;
  return (
    <group position={p.en ?? [0, 0, 0]} scale={[esc, esc, esc]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -8]}>
        <planeGeometry args={[30, 34]} />
        <meshStandardMaterial color="#5a5e66" roughness={1} />
      </mesh>
      {Array.from({ length: n }).map((_, i) => {
        const x = ((i % cols) - (cols - 1) / 2) * 4.2, z = -Math.floor(i / cols) * 6.5;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1.2, 0]}>
              <boxGeometry args={[3.4, 2.4, 5.2]} />
              <meshStandardMaterial color="#8c929c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.5, 0]}>
              <boxGeometry args={[3.6, 0.25, 5.4]} />
              <meshStandardMaterial color="#5b77b8" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 14, 2.5, -8]}>
          <boxGeometry args={[0.5, 5, 34]} />
          <meshStandardMaterial color="#9a9ea6" roughness={0.9} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`h${s}`} position={[0, 2.5, -8 + s * 17]}>
          <boxGeometry args={[28, 5, 0.5]} />
          <meshStandardMaterial color="#9a9ea6" roughness={0.9} />
        </mesh>
      ))}
      {p.nombre ? <Rotulo texto={p.nombre} p={[0, 3.6, 9.3]} ancho={6} color="#ffffff" fondo="rgba(20,22,30,0.85)" /> : null}
      <Brillos puntos={[[-14, 5.4, 9], [14, 5.4, 9], [-14, 5.4, -25], [14, 5.4, -25]].map((q) => ({ p: q as V3, tam: 5, color: "#e6efff" }))} />
    </group>
  );
};

// Casa sola (para «familia», «hogar», «vecino»)
export const Casa: React.FC<Base & { color?: string; luz?: boolean }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const color = p.color ?? "#c9a27a";
  return (
    <group position={p.en ?? [0, 0, 0]} rotation-y={p.mira ?? 0} scale={[esc, esc, esc]}>
      <Sombra tam={6} />
      <mesh position={[0, 1.4, 0]}>
        <boxGeometry args={[4, 2.8, 3.4]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.3, 0]} rotation-y={Math.PI / 4}>
        <coneGeometry args={[3.3, 1.4, 4]} />
        <meshStandardMaterial color="#7a3b2e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.9, 1.71]}>
        <planeGeometry args={[0.9, 1.8]} />
        <meshStandardMaterial color="#3a2a22" />
      </mesh>
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 1.6, 1.71]}>
          <planeGeometry args={[0.8, 0.8]} />
          {p.luz ? <meshBasicMaterial color="#ffd08a" toneMapped={false} /> : <meshStandardMaterial color="#26303c" />}
        </mesh>
      ))}
      {p.luz ? <Halo p={[0, 1.6, 2.2]} tam={5} color="#ffc98a" fuerza={0.5} /> : null}
    </group>
  );
};

// Brillo suelto (para dar ambiente: el sol detrás de algo, una explosión de luz)
export const Luz: React.FC<Base & { tam?: number; color?: string; fuerza?: number }> = (p) => (
  <Halo p={p.en ?? [0, 3, 0]} tam={(p.tam ?? 6) * (p.k ?? 1)} color={p.color ?? "#ffe0a0"} fuerza={p.fuerza ?? 0.7} />
);

export { texturaBrillo };

// Pancarta grande con texto, sostenida por dos palos (protestas, celebraciones, mítines)
export const Pancarta: React.FC<Base & { texto: string; ancho?: number; fondo?: string; color?: string; borde?: string }> = (p) => {
  const esc = (p.escala ?? 1) * (p.k ?? 1);
  const ancho = p.ancho ?? 7;
  const tex = useLienzo(1400, 320, (c) => {
    c.fillStyle = p.fondo ?? "#f4f4f4";
    c.fillRect(0, 0, 1400, 320);
    if (p.borde) {
      c.fillStyle = p.borde;
      c.fillRect(0, 0, 1400, 26);
      c.fillRect(0, 294, 1400, 26);
    }
    c.fillStyle = p.color ?? "#1f3f9a";
    c.textAlign = "center";
    c.textBaseline = "middle";
    let tam = 220;
    c.font = `800 ${tam}px Montserrat`;
    while (c.measureText(p.texto).width > 1300 && tam > 60) {
      tam -= 8;
      c.font = `800 ${tam}px Montserrat`;
    }
    c.fillText(p.texto, 700, 170);
  }, [p.texto, p.fondo, p.color, p.borde]);
  const ola = Math.sin(p.t * 2.2) * 0.05;
  return (
    <group position={p.en ?? [0, 2.4, 0]} rotation-y={p.mira ?? 0} scale={[esc, esc, esc]}>
      {[-ancho / 2, ancho / 2].map((x) => (
        <mesh key={x} position={[x, -0.6, -0.05]}>
          <cylinderGeometry args={[0.05, 0.05, 3.2, 6]} />
          <meshStandardMaterial color="#6b4a2a" />
        </mesh>
      ))}
      {tex ? (
        <mesh position={[0, 0.3 + ola * 0.3, 0]} rotation-x={ola}>
          <planeGeometry args={[ancho, ancho * (320 / 1400)]} />
          <meshStandardMaterial key={tex.uuid} map={tex} side={THREE.DoubleSide} roughness={0.85} />
        </mesh>
      ) : null}
    </group>
  );
};
