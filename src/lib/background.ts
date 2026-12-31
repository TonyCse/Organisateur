import { z } from "zod";

export const MAX_BACKGROUND_BYTES = 2_000_000;

/** Opacité du voile, reçue dans l'adresse de la requête d'envoi. */
export const veilSchema = z.coerce.number().min(0).max(1);

export type Background = { url: string; veil: number };

/** Les octets font foi, pas le type annoncé par le navigateur. */
export function isJpeg(data: Uint8Array): boolean {
  return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
}

type Rgb = readonly [number, number, number];

/** Luminance relative, de 0 (noir) à 1 (blanc), selon WCAG. */
export function luminance([r, g, b]: Rgb): number {
  const linear = (value: number) => {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Fond le plus clair qui laisse 4,5:1 aux textes adoucis et à l'accent doré. */
const MAX_LUMINANCE = 0.085;

/** Plus petit voile qui rend les zones claires assez sombres pour les textes. */
export function veilFor(pixels: readonly Rgb[], night: Rgb): number {
  const [brightest] = [...pixels]
    .sort((a, b) => luminance(b) - luminance(a))
    // Quelques points isolés, comme un reflet, ne doivent pas tout assombrir.
    .slice(Math.floor(pixels.length * 0.01));
  if (!brightest) return 0;

  for (let veil = 0; veil < 1; veil += 0.02) {
    const mix = (i: 0 | 1 | 2) => brightest[i] * (1 - veil) + night[i] * veil;
    if (luminance([mix(0), mix(1), mix(2)]) <= MAX_LUMINANCE) return Number(veil.toFixed(2));
  }
  return 1;
}
