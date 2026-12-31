import { describe, expect, it } from "vitest";
import { FULL_Y, levelToY, RIM_Y } from "@/features/water/geometry";
import { advance, createWater, isResting, setTarget, type Water } from "@/features/water/simulation";
import { addGlasses, describeProgress, formatVolume, glassesSchema } from "@/lib/water";

/** Fait tourner la simulation jusqu'au repos et rend la durée écoulée. */
function run(water: Water, each: (time: number) => void = () => {}, fps = 60): number {
  let time = 0;
  while (advance(water, 1 / fps)) {
    time += 1 / fps;
    each(time);
    if (time > 20) throw new Error("L'eau ne se calme jamais");
  }
  return time;
}

describe("simulation", () => {
  it("ne bouge pas tant que rien ne change", () => {
    const water = createWater(0.5);
    expect(isResting(water)).toBe(true);
    setTarget(water, 0.5);
    expect(advance(water, 1)).toBe(false);
  });

  it("verse, monte avec un léger dépassement, puis s'arrête exactement au niveau", () => {
    const water = createWater(0.25);
    let poured = false, waves = 0, bubbles = 0, highest = 0;
    setTarget(water, 0.375);
    const time = run(water, () => {
      poured ||= water.streams.length > 0;
      waves = Math.max(waves, ...water.heights);
      bubbles = Math.max(bubbles, water.bubbles.length);
      highest = Math.max(highest, water.level);
    });
    expect(poured).toBe(true);
    expect(waves).toBeGreaterThan(1);
    expect(bubbles).toBeGreaterThan(2);
    expect(highest).toBeGreaterThan(0.375);
    expect(highest).toBeLessThan(0.41);
    expect(water.level).toBe(0.375);
    expect(time).toBeLessThan(7);
  });

  it("descend sans filet", () => {
    const water = createWater(0.5);
    setTarget(water, 0.375);
    run(water, () => expect(water.streams).toHaveLength(0));
    expect(water.level).toBe(0.375);
  });

  it("enchaîne des clics rapides sans jamais couper le filet ni faire sauter le niveau", () => {
    const water = createWater(0);
    let previous = 0;
    for (let click = 1; click <= 6; click++) {
      setTarget(water, click / 8);
      for (let frame = 0; frame < 6; frame++) {
        advance(water, 1 / 60);
        expect(water.streams.filter((stream) => stream.tail === null)).toHaveLength(1);
        expect(Math.abs(water.level - previous)).toBeLessThan(0.05);
        previous = water.level;
      }
    }
    run(water);
    expect(water.level).toBe(0.75);
  });

  it("retire pendant que ça verse : le filet se coupe et le niveau suit", () => {
    const water = createWater(0.25);
    setTarget(water, 0.75);
    for (let i = 0; i < 40; i++) advance(water, 1 / 60);
    setTarget(water, 0.5);
    run(water);
    expect(water.level).toBe(0.5);
  });

  it("verse aussi pour un ajout minuscule", () => {
    const water = createWater(0.1);
    setTarget(water, 0.11);
    let poured = false;
    run(water, () => (poured ||= water.streams.length > 0));
    expect(poured).toBe(true);
    expect(water.level).toBe(0.11);
  });

  it("ne déborde pas, même plein", () => {
    const water = createWater(0);
    setTarget(water, 5);
    let top = Infinity;
    run(water, () => (top = Math.min(top, levelToY(water.level) - Math.max(...water.heights))));
    expect(levelToY(water.level)).toBe(FULL_Y);
    expect(top).toBeGreaterThan(RIM_Y);
  });

  it("se comporte pareil à 30, 60 et 120 images par seconde", () => {
    const levels = [30, 60, 120].map((fps) => {
      const water = createWater(0.2);
      setTarget(water, 0.6);
      for (let i = 0; i < fps; i++) advance(water, 1 / fps);
      return water.level;
    });
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(0.02);
  });
});

it("formate les volumes", () => {
  expect([0, 50, 100, 125, 150, 200].map(formatVolume)).toEqual([
    "0 cl", "50 cl", "1 L", "1,25 L", "1,5 L", "2 L",
  ]);
});

it("décrit la progression", () => {
  expect(describeProgress(0, 200, 25)).toBe("0 verre sur 8");
  expect(describeProgress(50, 200, 25)).toBe("2 verres sur 8");
  expect(describeProgress(200, 200, 25)).toBe("Objectif atteint");
  expect(describeProgress(60, 200, 33)).toBe("1 verre sur 7");
});

it("borne les quantités et les gestes", () => {
  expect(addGlasses(0, -1, 25)).toBe(0);
  expect(addGlasses(1990, 3, 25)).toBe(2000);
  expect([0, 4, -2, 1.5, "1"].some((value) => glassesSchema.safeParse(value).success)).toBe(false);
});
