import { FLOOR_Y, levelToY } from "./geometry";

/**
 * Physique du verre d'eau. Aucun accès au DOM ni à l'horloge : tout avance
 * par `advance`, ce qui la rend testable et indépendante de la fréquence d'écran.
 * Longueurs dans le repère de geometry.ts, temps en secondes.
 */

export const COLUMNS = 48;
const STEP = 1 / 120;
/** Après une pause (onglet masqué), on reprend sans rattraper le temps perdu. */
const MAX_FRAME = 0.1;

const GRAVITY = 2600;
const STREAM_SPEED = 350;
const MIN_FILL_RATE = 0.3;
/** Le filet s'arrête un peu avant la fin : ce qui est en l'air finit le remplissage. */
const LAST_DROPS = 0.2;

const LEVEL_STIFFNESS = 90;
const LEVEL_DAMPING = 11.5;

const WAVE_TENSION = 2600;
const WAVE_RESTORE = 24;
const WAVE_DAMPING = 2.4;
const MAX_WAVE = 8;

const MAX_BUBBLES = 24;
const RING_LIFE = 0.9;

type Stream = { head: number; headSpeed: number; tail: number | null; tailSpeed: number };
export type Bubble = { x: number; y: number; radius: number; phase: number };
export type Ring = { age: number };

export type Water = {
  /** Niveau affiché, avec son inertie */
  level: number;
  speed: number;
  /** Eau déjà arrivée dans le verre */
  filled: number;
  target: number;
  pouring: boolean;
  streams: Stream[];
  heights: Float32Array;
  speeds: Float32Array;
  bubbles: Bubble[];
  rings: Ring[];
  time: number;
  carry: number;
  nextBubble: number;
  nextRing: number;
  seed: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function createWater(level: number): Water {
  const start = clamp01(level);
  return {
    level: start,
    speed: 0,
    filled: start,
    target: start,
    pouring: false,
    streams: [],
    heights: new Float32Array(COLUMNS),
    speeds: new Float32Array(COLUMNS),
    bubbles: [],
    rings: [],
    time: 0,
    carry: 0,
    nextBubble: 0,
    nextRing: 0,
    seed: 1,
  };
}

/** Vers le haut, un filet tombe. Vers le bas, le niveau descend seul. */
export function setTarget(water: Water, level: number): void {
  const target = clamp01(level);
  if (target === water.target) return;
  water.target = target;
  if (target > water.filled) {
    water.pouring = true;
    return;
  }
  stopPouring(water);
  water.filled = target;
  // L'eau penche un peu en descendant.
  for (let i = 0; i < COLUMNS; i++) {
    water.speeds[i] = (water.speeds[i] ?? 0) + (i / (COLUMNS - 1) - 0.5) * 70;
  }
}

/** Place l'eau directement à son niveau, sans animation. */
export function settle(water: Water, level = water.target): void {
  Object.assign(water, createWater(level));
}

export function isResting(water: Water): boolean {
  return (
    !water.pouring &&
    water.streams.length === 0 &&
    water.bubbles.length === 0 &&
    water.rings.length === 0 &&
    Math.abs(water.filled - water.level) < 0.0005 &&
    Math.abs(water.speed) < 0.001 &&
    water.heights.every((height) => Math.abs(height) < 0.08) &&
    water.speeds.every((speed) => Math.abs(speed) < 1)
  );
}

/** Avance de `seconds`. Rend faux quand l'eau est immobile. */
export function advance(water: Water, seconds: number): boolean {
  water.carry += Math.min(seconds, MAX_FRAME);
  while (water.carry >= STEP) {
    water.carry -= STEP;
    step(water, STEP);
  }
  if (!isResting(water)) return true;
  settle(water);
  return false;
}

function random(water: Water): number {
  water.seed = (water.seed * 16807) % 2147483647;
  return water.seed / 2147483647;
}

function stopPouring(water: Water): void {
  water.pouring = false;
  for (const stream of water.streams) {
    if (stream.tail !== null) continue;
    stream.tail = 0;
    stream.tailSpeed = STREAM_SPEED;
  }
}

function step(water: Water, dt: number): void {
  water.time += dt;
  const surface = levelToY(water.level);
  const contact = moveStreams(water, surface, dt);
  fill(water, contact, dt);
  moveLevel(water, dt);
  if (contact) stir(water, surface, dt);
  moveWaves(water, dt);

  for (const bubble of water.bubbles) bubble.y -= (26 + bubble.radius * 20) * dt;
  water.bubbles = water.bubbles.filter((bubble) => bubble.y > surface + bubble.radius);
  for (const ring of water.rings) ring.age += dt / RING_LIFE;
  water.rings = water.rings.filter((ring) => ring.age < 1);
}

/** Rend vrai si un filet touche la surface. */
function moveStreams(water: Water, surface: number, dt: number): boolean {
  if (water.pouring && !water.streams.some((stream) => stream.tail === null)) {
    water.streams.push({ head: 0, headSpeed: STREAM_SPEED, tail: null, tailSpeed: 0 });
  }
  for (const stream of water.streams) {
    stream.headSpeed += GRAVITY * dt;
    stream.head += stream.headSpeed * dt;
    if (stream.tail === null) continue;
    stream.tailSpeed += GRAVITY * dt;
    stream.tail += stream.tailSpeed * dt;
  }
  water.streams = water.streams.filter(({ tail }) => tail === null || tail < surface);
  return water.streams.some(({ head }) => head >= surface);
}

function fill(water: Water, contact: boolean, dt: number): void {
  const missing = water.target - water.filled;
  if (missing <= 0) return;
  if (contact) {
    const rate = Math.max(MIN_FILL_RATE, missing * 1.6);
    water.filled = Math.min(water.target, water.filled + rate * dt);
    if (missing <= rate * LAST_DROPS) stopPouring(water);
  } else if (!water.pouring && water.streams.length === 0) {
    water.filled = water.target;
  }
}

function moveLevel(water: Water, dt: number): void {
  const pull = LEVEL_STIFFNESS * (water.filled - water.level) - LEVEL_DAMPING * water.speed;
  water.speed += pull * dt;
  water.level += water.speed * dt;
  if (water.level < 0) {
    water.level = 0;
    water.speed = 0;
  }
}

/** Le filet creuse la surface, pousse des ronds et entraîne des bulles. */
function stir(water: Water, surface: number, dt: number): void {
  const middle = COLUMNS / 2;
  const push = (Math.sin(water.time * 38) + Math.sin(water.time * 23 + 1)) * 420 - 160;
  for (let offset = -2; offset <= 1; offset++) {
    const i = middle + offset;
    water.speeds[i] = (water.speeds[i] ?? 0) - push * dt;
  }

  water.nextRing -= dt;
  if (water.nextRing <= 0) {
    water.nextRing = 0.18;
    water.rings.push({ age: 0 });
  }

  const depth = FLOOR_Y - surface;
  water.nextBubble -= dt;
  if (water.nextBubble <= 0 && depth > 16 && water.bubbles.length < MAX_BUBBLES) {
    water.nextBubble = 0.06;
    water.bubbles.push({
      x: (random(water) - 0.5) * 0.7,
      y: surface + 10 + random(water) * Math.min(90, depth - 14),
      radius: 0.9 + random(water) * 1.9,
      phase: random(water) * Math.PI * 2,
    });
  }
}

function moveWaves({ heights, speeds }: Water, dt: number): void {
  let mean = 0;
  for (let i = 0; i < COLUMNS; i++) {
    const height = heights[i] ?? 0;
    const left = heights[i - 1] ?? height;
    const right = heights[i + 1] ?? height;
    const pull =
      WAVE_TENSION * (left + right - 2 * height) -
      WAVE_RESTORE * height -
      WAVE_DAMPING * (speeds[i] ?? 0);
    speeds[i] = (speeds[i] ?? 0) + pull * dt;
  }
  for (let i = 0; i < COLUMNS; i++) {
    const height = (heights[i] ?? 0) + (speeds[i] ?? 0) * dt;
    heights[i] = Math.min(MAX_WAVE, Math.max(-MAX_WAVE, height));
    mean += (heights[i] ?? 0) / COLUMNS;
  }
  // Les vagues déplacent l'eau, elles n'en ajoutent pas.
  for (let i = 0; i < COLUMNS; i++) heights[i] = (heights[i] ?? 0) - mean;
}
