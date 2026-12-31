import { expect, it } from "vitest";
import { sceneAt } from "@/config/scenes";

it("choisit l'ambiance selon l'heure", () => {
  const hours = [0, 5.9, 6, 9, 17.5, 21, 23.9];
  expect(hours.map((h) => sceneAt(Math.floor(h * 60)))).toEqual([
    "night", "night", "dawn", "day", "dusk", "night", "night",
  ]);
});
