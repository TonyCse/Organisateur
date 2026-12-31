import { describe, expect, it } from "vitest";
import { lensMap, MAX_SHIFT, shiftAt } from "@/lib/lens";
import { parseTheme } from "@/lib/theme";

describe("lentille du verre", () => {
  it("dévie fort près du bord et plus du tout au centre", () => {
    expect(shiftAt(3)).toBeGreaterThan(shiftAt(15));
    expect(shiftAt(3)).toBeGreaterThan(5);
    expect(shiftAt(40)).toBe(0);
    for (let depth = 0; depth < 40; depth++) {
      expect(shiftAt(depth)).toBeGreaterThanOrEqual(0);
      expect(shiftAt(depth)).toBeLessThanOrEqual(MAX_SHIFT);
    }
  });

  it("dévie toujours vers l'intérieur, de façon symétrique", () => {
    const map = lensMap(100, 80, 20, 1);
    const at = (x: number, y: number) => [map[(y * 100 + x) * 4], map[(y * 100 + x) * 4 + 1]];
    expect(at(50, 40)).toEqual([128, 128]);
    const [left = 0] = at(3, 40);
    const [right = 0] = at(96, 40);
    expect(left).toBeGreaterThan(128);
    expect(Math.abs(left + right - 256)).toBeLessThanOrEqual(1);
    expect(at(50, 3)[1]).toBeGreaterThan(128);
  });
});

it("un cookie d'apparence inconnu revient au réglage de l'appareil", () => {
  expect(parseTheme("dark")).toBe("dark");
  expect(parseTheme("<script>")).toBe("system");
  expect(parseTheme(undefined)).toBe("system");
});
