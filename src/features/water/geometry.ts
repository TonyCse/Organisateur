/** Repère commun au verre (SVG) et à l'eau (canvas). */
export const VIEW = { width: 200, height: 480 } as const;

export const CENTER_X = 100;
/** Bord supérieur du verre. Au-dessus : la place du filet d'eau. */
export const RIM_Y = 120;
/** Fond intérieur, puis dessous du verre : l'écart fait l'épaisseur du culot. */
export const FLOOR_Y = 432;
export const BASE_Y = 460;
/** Surface de l'eau à 100 % : un peu sous le bord, pour laisser vivre les vagues. */
export const FULL_Y = 141;

const RIM_RADIUS = 68;
const BASE_RADIUS = 51;
const WALL = 4;
/** Aplatissement des ellipses : le verre est vu légèrement d'en haut. */
export const TILT = 0.13;

export function outerRadius(y: number): number {
  return RIM_RADIUS + ((BASE_RADIUS - RIM_RADIUS) * (y - RIM_Y)) / (BASE_Y - RIM_Y);
}

export function innerRadius(y: number): number {
  return outerRadius(y) - WALL;
}

/** 0 = vide, 1 = objectif atteint */
export function levelToY(level: number): number {
  return FLOOR_Y + (FULL_Y - FLOOR_Y) * level;
}
