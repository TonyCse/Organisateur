import { BASE_Y, CENTER_X, FLOOR_Y, innerRadius, levelToY, RIM_Y, TILT, VIEW } from "./geometry";
import { COLUMNS, type Water } from "./simulation";

/** Couleurs lues dans les tokens CSS, une fois par montage. */
export type Palette = {
  light: string;
  body: string;
  deep: string;
  surface: string;
  surfaceEdge: string;
  shine: string;
  stream: string;
  /** Mêmes teintes à opacité nulle : « transparent » virerait au gris dans un dégradé. */
  deepClear: string;
  shineClear: string;
  streamClear: string;
};

export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(`--water-${name}`).trim();
  return {
    light: read("light"),
    body: read("body"),
    deep: read("deep"),
    surface: read("surface"),
    surfaceEdge: read("surface-edge"),
    shine: read("shine"),
    stream: read("stream"),
    deepClear: read("deep-clear"),
    shineClear: read("shine-clear"),
    streamClear: read("stream-clear"),
  };
}

type Ctx = CanvasRenderingContext2D;

/** Hauteur de vague à une abscisse relative (-1 à gauche, 1 à droite). */
function waveAt(water: Water, x: number): number {
  const position = ((x + 1) / 2) * (COLUMNS - 1);
  const i = Math.min(COLUMNS - 2, Math.max(0, Math.floor(position)));
  const a = water.heights[i] ?? 0;
  const b = water.heights[i + 1] ?? 0;
  return a + (b - a) * (position - i);
}

/** Moitié avant (1) ou arrière (-1) de la surface, de gauche à droite. */
function traceSurface(ctx: Ctx, water: Water, y: number, radius: number, side: 1 | -1) {
  for (let i = 0; i <= 40; i++) {
    const angle = Math.PI - (Math.PI * i) / 40;
    const x = Math.cos(angle);
    // Les vagues s'écrasent contre la paroi et sont plus discrètes au fond.
    const wave = waveAt(water, x) * (side === 1 ? 1 : 0.6);
    ctx.lineTo(CENTER_X + radius * x, y + side * Math.sin(angle) * radius * TILT - wave);
  }
}

export function draw(ctx: Ctx, water: Water, colors: Palette, scale: number): void {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const y = levelToY(water.level);
  const hasWater = water.level > 0.002;

  if (hasWater) drawBody(ctx, water, colors, y);
  drawStreams(ctx, water, colors, hasWater ? y : FLOOR_Y);
  if (hasWater) drawSurfaceLine(ctx, water, colors, y);
}

function drawBody(ctx: Ctx, water: Water, colors: Palette, y: number) {
  const radius = innerRadius(y);
  const floor = innerRadius(FLOOR_Y);

  ctx.save();
  ctx.beginPath();
  traceSurface(ctx, water, y, radius, 1);
  ctx.lineTo(CENTER_X + floor, FLOOR_Y);
  ctx.ellipse(CENTER_X, FLOOR_Y, floor, floor * TILT, 0, 0, Math.PI);
  ctx.closePath();
  const depth = ctx.createLinearGradient(0, y, 0, FLOOR_Y + floor * TILT);
  depth.addColorStop(0, colors.light);
  depth.addColorStop(0.35, colors.body);
  depth.addColorStop(1, colors.deep);
  ctx.fillStyle = depth;
  ctx.fill();

  // Volume : les bords d'un cylindre d'eau sont plus sombres que son centre.
  ctx.clip();
  const sides = ctx.createLinearGradient(CENTER_X - radius, 0, CENTER_X + radius, 0);
  sides.addColorStop(0, colors.deep);
  sides.addColorStop(0.16, colors.deepClear);
  sides.addColorStop(0.84, colors.deepClear);
  sides.addColorStop(1, colors.deep);
  ctx.fillStyle = sides;
  ctx.fillRect(0, y - 20, VIEW.width, BASE_Y - y + 20);

  for (const bubble of water.bubbles) {
    const x = CENTER_X + bubble.x * radius + Math.sin(water.time * 5 + bubble.phase) * 1.6;
    ctx.beginPath();
    ctx.arc(x, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.strokeStyle = colors.shine;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - bubble.radius * 0.3, bubble.y - bubble.radius * 0.3, bubble.radius * 0.35, 0, 7);
    ctx.fillStyle = colors.shine;
    ctx.fill();
  }
  ctx.restore();

  // Surface vue d'en haut
  ctx.save();
  ctx.beginPath();
  traceSurface(ctx, water, y, radius, -1);
  for (let i = 40; i >= 0; i--) {
    const angle = Math.PI - (Math.PI * i) / 40;
    const x = Math.cos(angle);
    ctx.lineTo(CENTER_X + radius * x, y + Math.sin(angle) * radius * TILT - waveAt(water, x));
  }
  ctx.closePath();
  const top = ctx.createLinearGradient(0, y - radius * TILT, 0, y + radius * TILT);
  top.addColorStop(0, colors.surfaceEdge);
  top.addColorStop(1, colors.surface);
  ctx.fillStyle = top;
  ctx.fill();

  ctx.clip();
  ctx.strokeStyle = colors.shine;
  for (const { age } of water.rings) {
    ctx.globalAlpha = (1 - age) ** 2 * 0.8;
    ctx.lineWidth = 1.4 * (1 - age) + 0.3;
    ctx.beginPath();
    ctx.ellipse(CENTER_X, y, radius * age, radius * age * TILT, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Ménisque : fin trait de lumière là où l'eau touche la paroi avant. */
function drawSurfaceLine(ctx: Ctx, water: Water, colors: Palette, y: number) {
  ctx.beginPath();
  traceSurface(ctx, water, y, innerRadius(y), 1);
  ctx.strokeStyle = colors.shine;
  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.75;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawStreams(ctx: Ctx, water: Water, colors: Palette, surface: number) {
  for (const { head, tail } of water.streams) {
    const from = tail ?? 0;
    const to = Math.min(head, surface);
    if (to - from < 1) continue;

    // L'eau accélère en tombant : le filet s'affine et ondule de plus en plus.
    const side = (at: number, sign: number) => {
      const fall = at / VIEW.height;
      const sway = Math.sin(at * 0.018 - water.time * 7) * 2.4 * fall;
      const width = 5.6 - 2.6 * fall + Math.sin(at * 0.09 - water.time * 26) * 0.7;
      const taper = Math.min(1, (at - from) / 14 + (tail === null ? 1 : 0.15), (to - at) / 10 + 0.35);
      return CENTER_X + sway + sign * width * taper;
    };
    const line = (offset: number) => {
      for (let at = from; at < to; at += 4) ctx.lineTo(side(at, offset), at);
      ctx.lineTo(side(to, offset), to);
    };

    const fade = ctx.createLinearGradient(0, 0, 0, RIM_Y);
    fade.addColorStop(0, colors.streamClear);
    fade.addColorStop(1, colors.stream);
    ctx.fillStyle = fade;
    ctx.beginPath();
    line(-1);
    for (let at = to; at > from; at -= 4) ctx.lineTo(side(at, 1), at);
    ctx.lineTo(side(from, 1), from);
    ctx.closePath();
    ctx.fill();

    const shine = ctx.createLinearGradient(0, 0, 0, RIM_Y);
    shine.addColorStop(0, colors.shineClear);
    shine.addColorStop(1, colors.shine);
    ctx.strokeStyle = shine;
    ctx.lineWidth = 0.9;
    for (const [offset, alpha] of [[-0.9, 0.85], [0.35, 0.5], [0.9, 0.6]] as const) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      line(offset);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
