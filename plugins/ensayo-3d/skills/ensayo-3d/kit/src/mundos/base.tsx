import React, { useMemo } from "react";
import * as THREE from "three";
import { Ambiente } from "../estilo";
import { azar, texturaBrillo, texturaNube } from "../util";

// Cielo: esfera con degradado (arriba / medio / horizonte), sol o luna con halo, y estrellas de noche
export const Cielo: React.FC<{ a: Ambiente; astroDir?: [number, number, number] }> = ({ a, astroDir }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          arriba: { value: new THREE.Color(a.cielo[0]) },
          medio: { value: new THREE.Color(a.cielo[1]) },
          horizonte: { value: new THREE.Color(a.cielo[2]) },
        },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 arriba; uniform vec3 medio; uniform vec3 horizonte; varying vec3 vDir;
          void main(){ float h = vDir.y; vec3 c = h < 0.0 ? horizonte * 0.9 : (h < 0.16 ? mix(horizonte, medio, smoothstep(0.0, 0.16, h)) : mix(medio, arriba, smoothstep(0.16, 0.65, h)));
          gl_FragColor = vec4(c, 1.0); }`,
      }),
    [a],
  );
  const estrellas = useMemo(() => {
    if (!a.estrellas) return null;
    const r = azar(7);
    const n = 700;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, y = 0.12 + r() * 0.88;
      const rad = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * rad * 380, y * 380, Math.sin(th) * rad * 380], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [a]);
  const dir = new THREE.Vector3(...(astroDir ?? (a.astro === "luna" ? [0.45, 0.35, -1] : [0, 0.05, -1]))).normalize();
  return (
    <group>
      <mesh material={mat} renderOrder={-10}>
        <sphereGeometry args={[400, 32, 16]} />
      </mesh>
      {estrellas ? (
        <points geometry={estrellas}>
          <pointsMaterial color="#ffffff" size={1.3} sizeAttenuation={false} transparent opacity={0.8} fog={false} depthWrite={false} />
        </points>
      ) : null}
      {a.astro ? (
        <group position={dir.clone().multiplyScalar(350).toArray()}>
          <sprite scale={a.astro === "sol" ? [150, 150, 1] : [70, 70, 1]}>
            <spriteMaterial map={texturaBrillo()} color={a.astroColor} transparent opacity={a.astro === "sol" ? 0.7 : 0.55} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <mesh>
            <circleGeometry args={[a.astro === "sol" ? 9 : 7, 32]} />
            <meshBasicMaterial color={a.astroColor} fog={false} toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

// Nubes esponjosas lejos (siempre de frente a la cámara), se mueven despacito
export const Nubes: React.FC<{ a: Ambiente; t: number }> = ({ a, t }) => {
  const lista = useMemo(() => {
    if (!a.nubes) return [];
    const r = azar(23);
    const n = a.nubes.cantidad ?? 12;
    return Array.from({ length: n }, (_, i) => {
      const ang = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.5; // casi todas delante
      const elev = 0.05 + Math.pow(r(), 1.4) * 0.32 * (a.nubes!.alto ?? 1);
      const rad = 300;
      const ancho = 90 + r() * 120;
      return { ang, elev, rad, ancho, alto: ancho * (0.38 + r() * 0.14), sem: 1 + (i % 5), vel: 0.0006 + r() * 0.0008 };
    });
  }, [a]);
  if (!a.nubes) return null;
  return (
    <group>
      {lista.map((q, i) => {
        const ang = q.ang + t * q.vel;
        const y = Math.sin(q.elev) * q.rad;
        const h = Math.cos(q.elev) * q.rad;
        return (
          <sprite key={i} position={[Math.cos(ang) * h, y, Math.sin(ang) * h]} scale={[q.ancho, q.alto, 1]} renderOrder={-9}>
            <spriteMaterial map={texturaNube(q.sem)} color={a.nubes!.color} transparent opacity={a.nubes!.opacidad ?? 0.8} fog={false} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

export const Luces: React.FC<{ a: Ambiente; fuerza?: number }> = ({ a, fuerza = 1 }) => (
  <group>
    <hemisphereLight args={[a.hemiCielo, a.hemiSuelo, a.hemiFuerza * fuerza]} />
    <directionalLight position={[a.luzDir[0] * 50, a.luzDir[1] * 50, a.luzDir[2] * 50]} color={a.luz} intensity={a.luzFuerza * fuerza} />
    {/* relleno suave desde el lado de la cámara: con el sol de frente (contraluz) la gente no queda negra */}
    <directionalLight position={[-a.luzDir[0] * 30 + 8, 22, Math.abs(a.luzDir[2]) * 30 + 10]} color={a.hemiCielo} intensity={(a.luzDir[2] < -0.2 ? 0.75 : 0.35) * fuerza} />
    <ambientLight intensity={0.12 * fuerza} />
  </group>
);

export const Niebla: React.FC<{ a: Ambiente; cerca?: number; lejos?: number }> = ({ a, cerca, lejos }) => (
  <fog attach="fog" args={[a.niebla, cerca ?? a.nieblaCerca, lejos ?? a.nieblaLejos]} />
);

// Montañas de fondo (siluetas bajas con la niebla encima)
export const Montanas: React.FC<{ color: string; z?: number; alto?: number; semilla?: number; volcan?: boolean }> = ({ color, z = -170, alto = 16, semilla = 3, volcan = true }) => {
  const geo = useMemo(() => {
    const r = azar(semilla);
    const forma = new THREE.Shape();
    forma.moveTo(-260, 0);
    let x = -260;
    while (x < 260) {
      x += 12 + r() * 22;
      const centro = Math.abs(x) < 55 && volcan;
      const y = centro ? alto * (0.55 + 0.75 * Math.pow(1 - Math.abs(x) / 55, 1.6)) : alto * (0.3 + r() * 0.4);
      forma.lineTo(x, Math.max(2, y));
    }
    forma.lineTo(260, 0);
    forma.lineTo(-260, 0);
    return new THREE.ShapeGeometry(forma);
  }, [alto, semilla, volcan]);
  return (
    <mesh geometry={geo} position={[0, -0.5, z]}>
      <meshBasicMaterial color={color} />
    </mesh>
  );
};

// Muchos puntos de luz con halo (velas, faroles, ventanas, bombillos). Un solo dibujo para miles.
export const Brillos: React.FC<{
  puntos: { p: [number, number, number]; tam: number; color?: string; fase?: number; visible?: number }[];
  color?: string;
  tiempo?: number;
  parpadeo?: number;
}> = ({ puntos, color = "#ffc070", tiempo = 0, parpadeo = 0 }) => {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = puntos.length;
    const pos = new Float32Array(n * 3), tam = new Float32Array(n), col = new Float32Array(n * 3), fase = new Float32Array(n), vis = new Float32Array(n);
    const cc = new THREE.Color();
    puntos.forEach((q, i) => {
      pos.set(q.p, i * 3);
      tam[i] = q.tam;
      cc.set(q.color ?? color);
      col.set([cc.r, cc.g, cc.b], i * 3);
      fase[i] = q.fase ?? i * 1.37;
      vis[i] = q.visible ?? 1;
    });
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("tam", new THREE.BufferAttribute(tam, 1));
    g.setAttribute("col", new THREE.BufferAttribute(col, 3));
    g.setAttribute("fase", new THREE.BufferAttribute(fase, 1));
    g.setAttribute("vis", new THREE.BufferAttribute(vis, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { mapa: { value: texturaBrillo() }, tiempo: { value: 0 }, parpadeo: { value: 0 }, alto: { value: 1920 } },
      vertexShader: `attribute float tam; attribute vec3 col; attribute float fase; attribute float vis; uniform float tiempo; uniform float parpadeo; uniform float alto;
        varying vec3 vCol; varying float vVis;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); float f = 1.0 + parpadeo * (sin(tiempo*9.0 + fase*3.1)*0.12 + sin(tiempo*5.3 + fase)*0.08);
          gl_PointSize = tam * f * vis * (alto * 0.5) / max(0.1, -mv.z); vCol = col; vVis = vis; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D mapa; varying vec3 vCol; varying float vVis; void main(){ vec4 t = texture2D(mapa, gl_PointCoord); if (vVis <= 0.001) discard; gl_FragColor = vec4(vCol * t.a, t.a); }`,
    });
    return { geo: g, mat: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puntos]);
  mat.uniforms.tiempo.value = tiempo;
  mat.uniforms.parpadeo.value = parpadeo;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};

// Halo suelto (un farol, un foco, el sol de una escena)
export const Halo: React.FC<{ p: [number, number, number]; tam: number; color: string; fuerza?: number }> = ({ p, tam, color, fuerza = 0.8 }) => (
  <sprite position={p} scale={[tam, tam, 1]}>
    <spriteMaterial map={texturaBrillo()} color={color} transparent opacity={fuerza} depthWrite={false} blending={THREE.AdditiveBlending} />
  </sprite>
);

// Cono de luz (foco de escenario, reflector de helicóptero)
export const ConoLuz: React.FC<{ desde: [number, number, number]; hacia: [number, number, number]; radio?: number; color?: string; fuerza?: number }> = ({ desde, hacia, radio = 2, color = "#fff2d0", fuerza = 0.22 }) => {
  const { pos, quat, largo } = useMemo(() => {
    const a = new THREE.Vector3(...desde), b = new THREE.Vector3(...hacia);
    const d = b.clone().sub(a);
    const largo = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize());
    return { pos: a.clone().add(d.multiplyScalar(0.5)).toArray() as [number, number, number], quat: q, largo };
  }, [desde, hacia]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { color: { value: new THREE.Color(color) }, fuerza: { value: fuerza } },
        vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 color; uniform float fuerza; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float borde = pow(abs(dot(vN, vV)), 1.5); float a = fuerza * borde * (0.25 + 0.75*vY); gl_FragColor = vec4(color*a, a); }`,
      }),
    [color, fuerza],
  );
  return (
    <mesh position={pos} quaternion={quat} material={mat}>
      <cylinderGeometry args={[0.05, radio, largo, 32, 1, true]} />
    </mesh>
  );
};

// Charco de luz en el piso
export const CharcoLuz: React.FC<{ p: [number, number, number]; tam: number; color: string; fuerza?: number }> = ({ p, tam, color, fuerza = 0.6 }) => (
  <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation-x={-Math.PI / 2}>
    <planeGeometry args={[tam, tam]} />
    <meshBasicMaterial map={texturaBrillo()} color={color} transparent opacity={fuerza} depthWrite={false} blending={THREE.AdditiveBlending} />
  </mesh>
);
