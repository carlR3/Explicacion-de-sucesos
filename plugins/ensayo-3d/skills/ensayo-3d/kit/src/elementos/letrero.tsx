import React from "react";
import * as THREE from "three";
import { useLienzo, V3 } from "../util";

// Pastilla con texto dentro del mundo 3D (siempre de frente a la cámara). Misma pinta que las etiquetas de pantalla.
export const Letrero3D: React.FC<{ texto: string; p: V3; alto?: number; k?: number; estilo?: "normal" | "rojo" | "azul" | "dorado" | "claro"; sub?: string }> = ({ texto, p, alto = 0.6, k = 1, estilo = "normal", sub }) => {
  const anchoPx = Math.max(220, texto.length * 46 + 90);
  const altoPx = sub ? 170 : 120;
  const tex = useLienzo(anchoPx, altoPx, (c) => {
    const borde = estilo === "rojo" ? "#ff5a4f" : estilo === "azul" ? "#5aa8ff" : estilo === "dorado" ? "#f2c25a" : "rgba(255,255,255,0.55)";
    const fondo = estilo === "claro" ? "rgba(255,255,255,0.92)" : "rgba(12,14,26,0.85)";
    const letra = estilo === "claro" ? "#141824" : estilo === "rojo" ? "#ff7a6f" : estilo === "azul" ? "#9ccfff" : estilo === "dorado" ? "#ffd987" : "#ffffff";
    c.clearRect(0, 0, anchoPx, altoPx);
    c.fillStyle = fondo;
    c.strokeStyle = borde;
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(6, 6, anchoPx - 12, altoPx - 12, 26);
    c.fill();
    c.stroke();
    c.fillStyle = letra;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "800 64px Montserrat";
    c.fillText(texto, anchoPx / 2, sub ? 62 : altoPx / 2 + 3);
    if (sub) {
      c.font = "600 34px Montserrat";
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.fillText(sub, anchoPx / 2, 124);
    }
  }, [texto, sub, estilo]);
  if (!tex || k <= 0.01) return null;
  const ancho = alto * (anchoPx / altoPx);
  return (
    <sprite position={p} scale={[ancho * k, alto * k, 1]} renderOrder={20}>
      <spriteMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
};

// Plano con texto pegado a una superficie (letrero de una cárcel, de un edificio)
export const Rotulo: React.FC<{ texto: string; p: V3; ancho?: number; rot?: V3; color?: string; fondo?: string; brilla?: boolean }> = ({ texto, p, ancho = 3, rot = [0, 0, 0], color = "#ffffff", fondo = "rgba(0,0,0,0)", brilla }) => {
  const w = 1024, h = 256;
  const tex = useLienzo(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    if (fondo !== "rgba(0,0,0,0)") {
      c.fillStyle = fondo;
      c.beginPath();
      c.roundRect(10, 30, w - 20, h - 60, 30);
      c.fill();
    }
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    let tam = 150;
    c.font = `800 ${tam}px Montserrat`;
    while (c.measureText(texto).width > w - 80 && tam > 40) {
      tam -= 8;
      c.font = `800 ${tam}px Montserrat`;
    }
    if (brilla) {
      c.shadowColor = color;
      c.shadowBlur = 30;
    }
    c.fillText(texto, w / 2, h / 2 + 6);
  }, [texto, color, fondo, brilla]);
  if (!tex) return null;
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={[ancho, ancho / 4]} />
      <meshBasicMaterial key={tex ? (tex as any).uuid : "sin-textura"} map={tex} transparent toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};
