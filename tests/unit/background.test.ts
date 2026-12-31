import { describe, expect, it } from "vitest";
import { isJpeg, luminance, veilFor, veilSchema } from "@/lib/background";

const night = [6, 14, 38] as const;
const plain = (color: readonly [number, number, number]) => Array.from({ length: 200 }, () => color);

describe("voile de l'image de fond", () => {
  it("n'assombrit pas une image déjà sombre", () => {
    expect(veilFor(plain([20, 30, 60]), night)).toBe(0);
  });

  it("ramène une image blanche à un contraste de 4,5 avec les textes", () => {
    const veil = veilFor(plain([255, 255, 255]), night);
    const seen = night.map((value) => 255 * (1 - veil) + value * veil);
    const background = luminance([seen[0] ?? 0, seen[1] ?? 0, seen[2] ?? 0]);
    // Texte adouci : oklch(0.88 0.02 240), soit environ rgb(204, 217, 228).
    expect((luminance([204, 217, 228]) + 0.05) / (background + 0.05)).toBeGreaterThan(4.5);
    expect(veil).toBeLessThan(0.9);
  });
});

it("n'accepte que de vrais JPEG et un voile entre 0 et 1", () => {
  expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
  expect(isJpeg(new TextEncoder().encode("<svg onload=alert(1)>"))).toBe(false);
  expect(veilSchema.safeParse("0.4").data).toBe(0.4);
  expect(veilSchema.safeParse("2").success).toBe(false);
  expect(veilSchema.safeParse("abc").success).toBe(false);
});
