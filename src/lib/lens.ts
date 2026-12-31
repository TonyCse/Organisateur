/** Optique du verre : un bord bombé, plat au centre, qui dévie la lumière selon Snell. */

/** Largeur du bord bombé et épaisseur du verre, en pixels CSS. */
const BEZEL = 36;
const THICKNESS = 80;
const REFRACTIVE_INDEX = 1.5;

/** Déviation maximale en pixels : sert d'échelle à la carte de déplacement. */
export const MAX_SHIFT = 64;

/** Relief du bord, de 0 (arête) à 1 (plateau) : quart de superellipse, sans cassure au sommet. */
const relief = (x: number) => (1 - (1 - x) ** 4) ** 0.25;

/** Déviation vers l'intérieur, en pixels, à `depth` pixels du bord. */
export function shiftAt(depth: number): number {
  if (depth >= BEZEL) return 0;
  const x = Math.max(depth / BEZEL, 0.01);
  const step = 0.005;
  const slope = ((relief(x + step) - relief(x - step)) / (2 * step)) * (THICKNESS / BEZEL);
  const incidence = Math.atan(slope);
  const refracted = Math.asin(Math.sin(incidence) / REFRACTIVE_INDEX);
  return Math.min(MAX_SHIFT, Math.tan(incidence - refracted) * relief(x) * THICKNESS);
}

/**
 * Carte de déplacement d'une plaque arrondie, au format RGBA : rouge pour
 * l'horizontale, vert pour la verticale, 128 quand rien ne bouge.
 */
export function lensMap(
  width: number,
  height: number,
  radius: number,
  scale: number,
): Uint8ClampedArray<ArrayBuffer> {
  const map = new Uint8ClampedArray(width * height * 4);
  const halfWidth = width / scale / 2;
  const halfHeight = height / scale / 2;
  const corner = Math.min(radius, halfWidth, halfHeight);

  for (let row = 0; row < height; row++) {
    const y = (row + 0.5) / scale - halfHeight;
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5) / scale - halfWidth;
      // Distance signée à un rectangle arrondi, et direction du bord le plus proche.
      const dx = Math.abs(x) - halfWidth + corner;
      const dy = Math.abs(y) - halfHeight + corner;
      const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
      const depth = corner - outside - Math.min(Math.max(dx, dy), 0);
      const inCorner = dx > 0 && dy > 0 && outside > 0;
      const nx = inCorner ? dx / outside : Number(dx > dy);
      const ny = inCorner ? dy / outside : Number(dx <= dy);

      const shift = shiftAt(Math.max(depth, 0)) / MAX_SHIFT;
      const i = (row * width + column) * 4;
      map[i] = 128 - Math.sign(x) * nx * shift * 127;
      map[i + 1] = 128 - Math.sign(y) * ny * shift * 127;
      map[i + 2] = 128;
      map[i + 3] = 255;
    }
  }
  return map;
}
