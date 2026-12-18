/**
 * Vitral de medio punto (2026-12-18): el abanico de cristales que corona las
 * puertas de las casas habaneras. Se dibuja en SVG: radios de plomo, un
 * semicírculo central y gajos de cuatro colores. Lo usan la portada (arco
 * grande) y la luz proyectada en el suelo.
 */

const COLORES = [
  "var(--cristal-cobalto)",
  "var(--cristal-ambar)",
  "var(--cristal-rubi)",
  "var(--cristal-esmeralda)",
] as const;

/** Punto en el arco de radio r, ángulo a (0 = derecha, π = izquierda). */
const punto = (r: number, a: number) => [100 + r * Math.cos(a), 100 - r * Math.sin(a)] as const;

function gajo(r1: number, r2: number, a1: number, a2: number) {
  const [x1, y1] = punto(r2, a1);
  const [x2, y2] = punto(r2, a2);
  const [x3, y3] = punto(r1, a2);
  const [x4, y4] = punto(r1, a1);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 0 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 1 ${x4} ${y4}Z`;
}

import { useId } from "react";

const GAJOS = 9;

export default function Vitral({ className, encendido = true }: { className?: string; encendido?: boolean }) {
  const idLuz = `vitral-luz-${useId().replace(/:/g, "")}`;
  const piezas: { d: string; color: string; claro: boolean; i: number }[] = [];
  for (let i = 0; i < GAJOS; i++) {
    const a1 = (i / GAJOS) * Math.PI;
    const a2 = ((i + 1) / GAJOS) * Math.PI;
    // Corona exterior de color, corona media clara y alternada, como en los vitrales reales.
    piezas.push({ d: gajo(58, 98, a1, a2), color: COLORES[i % 4], claro: false, i });
    piezas.push({ d: gajo(30, 58, a1, a2), color: COLORES[(i + 2) % 4], claro: i % 2 === 0, i });
  }
  return (
    <svg
      className={className}
      viewBox="0 0 200 100"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      data-encendido={encendido ? "" : undefined}
    >
      {piezas.map((p, k) => (
        <path
          key={k}
          d={p.d}
          fill={p.claro ? "rgb(255 255 255 / 0.55)" : p.color}
          style={{ ["--i" as string]: p.i }}
          data-cristal=""
        />
      ))}
      {/* Semicírculo central (el «sol» del abanico). */}
      <path d={`M70 100 A30 30 0 0 1 130 100Z`} fill="var(--cristal-ambar)" data-cristal="" style={{ ["--i" as string]: 0 }} />
      {/* Luz detrás del cristal: más clara en el centro, como al sol. */}
      <defs>
        <radialGradient id={idLuz} cx="50%" cy="100%" r="100%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M2 100 A98 98 0 0 1 198 100Z" fill={`url(#${idLuz})`} data-luz="" />
      {/* Plomo: radios y arcos. */}
      <g fill="none" stroke="var(--color-plomo)" strokeWidth="1.6" strokeLinejoin="round">
        {Array.from({ length: GAJOS + 1 }, (_, i) => {
          const a = (i / GAJOS) * Math.PI;
          const [x1, y1] = punto(30, a);
          const [x2, y2] = punto(98, a);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
        <path d="M2 100 A98 98 0 0 1 198 100" strokeWidth="3.2" />
        <path d="M42 100 A58 58 0 0 1 158 100" />
        <path d="M70 100 A30 30 0 0 1 130 100" />
        <line x1="1" y1="99" x2="199" y2="99" strokeWidth="3.2" />
      </g>
    </svg>
  );
}
