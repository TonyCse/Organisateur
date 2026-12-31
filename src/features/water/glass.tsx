"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { draw, readPalette } from "./draw";
import {
  BASE_Y,
  CENTER_X,
  FLOOR_Y,
  innerRadius,
  outerRadius,
  RIM_Y,
  TILT,
  VIEW,
} from "./geometry";
import { advance, createWater, setTarget, settle, type Water } from "./simulation";

/** Au-delà, l'œil ne voit plus la différence mais le téléphone chauffe. */
const MAX_PIXEL_RATIO = 2;

type Engine = { water: Water; wake: () => void; paint: () => void };

/** Verre décoratif : l'information est donnée en toutes lettres à côté. */
export function Glass({ level }: { level: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const initialLevel = useRef(level);
  const still = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const water = createWater(initialLevel.current);
    const palette = readPalette(element);
    const scale =
      (element.clientWidth / VIEW.width) * Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    element.width = Math.round(VIEW.width * scale);
    element.height = Math.round(VIEW.height * scale);

    let frame = 0;
    let last = 0;
    const paint = () => draw(context, water, palette, scale);
    // Le navigateur suspend ces images quand l'onglet est masqué.
    const loop = (time: number) => {
      const moving = advance(water, (time - last) / 1000);
      last = time;
      paint();
      frame = moving ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    paint();
    engine.current = { water, wake, paint };
    return () => {
      cancelAnimationFrame(frame);
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    initialLevel.current = level;
    const current = engine.current;
    if (!current) return;
    if (still) {
      settle(current.water, level);
      current.paint();
    } else {
      setTarget(current.water, level);
      current.wake();
    }
  }, [level, still]);

  return (
    <div aria-hidden className="relative aspect-[200/236] w-full">
      <GlassBack />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <GlassFront />
    </div>
  );
}

const rim = outerRadius(RIM_Y);
const base = outerRadius(BASE_Y);
const floorOuter = outerRadius(FLOOR_Y);
const floorInner = innerRadius(FLOOR_Y);
const viewBox = `0 0 ${VIEW.width} ${VIEW.height}`;

/** Bande verticale qui suit l'inclinaison de la paroi, de `from` à `to` (-1 à 1). */
function band(from: number, to: number, top: number, bottom: number) {
  const point = (side: number, y: number) =>
    `${(CENTER_X + side * innerRadius(y)).toFixed(1)} ${(y + Math.sqrt(1 - side * side) * innerRadius(y) * TILT).toFixed(1)}`;
  return `M${point(from, top)}L${point(to, top)}L${point(to, bottom)}L${point(from, bottom)}z`;
}

const outline = `M${CENTER_X - rim} ${RIM_Y}L${CENTER_X - base} ${BASE_Y}A${base} ${base * TILT} 0 0 0 ${CENTER_X + base} ${BASE_Y}L${CENTER_X + rim} ${RIM_Y}`;

function GlassBack() {
  return (
    <svg viewBox={viewBox} className="absolute inset-0 size-full">
      <defs>
        <linearGradient id="verre-paroi">
          <stop offset="0" stopColor="var(--glass-shine)" stopOpacity="0.42" />
          <stop offset="0.12" stopColor="var(--glass-shine)" stopOpacity="0.1" />
          <stop offset="0.5" stopColor="var(--glass-shine)" stopOpacity="0.03" />
          <stop offset="0.88" stopColor="var(--glass-shine)" stopOpacity="0.1" />
          <stop offset="1" stopColor="var(--glass-shine)" stopOpacity="0.36" />
        </linearGradient>
      </defs>
      <path d={`${outline}z`} fill="url(#verre-paroi)" />
      {/* Bord arrière, vu à travers l'ouverture */}
      <path
        d={`M${CENTER_X - rim} ${RIM_Y}A${rim} ${rim * TILT} 0 0 1 ${CENTER_X + rim} ${RIM_Y}`}
        fill="none"
        stroke="var(--glass-shine)"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function GlassFront() {
  const ellipse = (y: number, radius: number) => ({
    cx: CENTER_X,
    cy: y,
    rx: radius,
    ry: radius * TILT,
  });

  return (
    <svg viewBox={viewBox} className="absolute inset-0 size-full">
      <defs>
        <linearGradient id="verre-reflet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--glass-shine)" stopOpacity="0.62" />
          <stop offset="0.55" stopColor="var(--glass-shine)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--glass-shine)" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="verre-culot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--glass-shade)" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="var(--glass-shine)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--glass-shine)" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {/* Reflets de fenêtre : larges à gauche, fins à droite */}
      <path d={band(-0.86, -0.66, RIM_Y + 10, FLOOR_Y - 6)} fill="url(#verre-reflet)" opacity="0.75" />
      <path d={band(-0.6, -0.55, RIM_Y + 10, FLOOR_Y - 6)} fill="url(#verre-reflet)" opacity="0.5" />
      <path d={band(0.5, 0.62, RIM_Y + 10, FLOOR_Y - 6)} fill="url(#verre-reflet)" opacity="0.55" />
      <path d={band(0.84, 0.9, RIM_Y + 10, FLOOR_Y - 6)} fill="url(#verre-reflet)" opacity="0.7" />

      {/* Culot épais : une ombre, puis la lumière qui s'y concentre */}
      <path
        d={`M${CENTER_X - floorOuter} ${FLOOR_Y}A${floorOuter} ${floorOuter * TILT} 0 0 0 ${CENTER_X + floorOuter} ${FLOOR_Y}L${CENTER_X + base} ${BASE_Y}A${base} ${base * TILT} 0 0 1 ${CENTER_X - base} ${BASE_Y}z`}
        fill="url(#verre-culot)"
      />
      <path
        d={`M${CENTER_X - floorInner} ${FLOOR_Y}A${floorInner} ${floorInner * TILT} 0 0 0 ${CENTER_X + floorInner} ${FLOOR_Y}`}
        fill="none"
        stroke="var(--glass-shine)"
        strokeOpacity="0.75"
        strokeWidth="1.3"
      />
      <ellipse {...ellipse(BASE_Y - 5, base * 0.8)} fill="var(--glass-shine)" fillOpacity="0.14" />

      <path d={outline} fill="none" stroke="var(--glass-shine)" strokeOpacity="0.6" strokeWidth="1.2" />
      {/* Bord avant : double trait, l'épaisseur du verre */}
      <path
        d={`M${CENTER_X - rim} ${RIM_Y}A${rim} ${rim * TILT} 0 0 0 ${CENTER_X + rim} ${RIM_Y}`}
        fill="none"
        stroke="var(--glass-shine)"
        strokeOpacity="0.9"
        strokeWidth="1.7"
      />
      <ellipse
        {...ellipse(RIM_Y, rim - 3)}
        fill="none"
        stroke="var(--glass-shine)"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
    </svg>
  );
}
