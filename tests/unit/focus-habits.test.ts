import { describe, expect, it } from "vitest";
import { formatCountdown, pause, remainingMs, resume, startFocusSchema, type FocusState } from "@/lib/focus";
import { lastSevenDays } from "@/lib/habits";

const T0 = Date.parse("2027-01-05T09:00:00Z");
const MIN = 60_000;
const running: FocusState = {
  id: "a", durationMin: 25, status: "RUNNING", endsAt: T0 + 25 * MIN, remainingSec: null, taskTitle: null,
};

describe("minuteur", () => {
  it("se calcule depuis l'heure de fin, même après une longue veille", () => {
    expect(remainingMs(running, T0)).toBe(25 * MIN);
    expect(remainingMs(running, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(remainingMs(running, T0 + 300 * MIN)).toBe(0);
    // Horloge du navigateur en retard : jamais plus que la durée prévue.
    expect(remainingMs(running, T0 - MIN)).toBe(25 * MIN);
  });

  it("fige le temps en pause et le reprend intact", () => {
    const paused = pause(running, T0 + 10 * MIN);
    expect(remainingMs(paused, T0 + 200 * MIN)).toBe(15 * MIN);
    const again = resume(paused, T0 + 200 * MIN);
    expect(again.endsAt).toBe(T0 + 215 * MIN);
    expect(remainingMs(again, T0 + 205 * MIN)).toBe(10 * MIN);
  });

  it("s'affiche en minutes et secondes", () => {
    expect([90 * MIN, 25 * MIN, 61_000, 60_001, 900, 0].map(formatCountdown)).toEqual([
      "90:00", "25:00", "01:01", "01:01", "00:01", "00:00",
    ]);
  });

  it("n'accepte que les durées prévues", () => {
    const base = { id: "3f0e1c52-6f0e-4a53-9d0c-0b7f6f1f0a11", taskId: null };
    expect(startFocusSchema.safeParse({ ...base, durationMin: 50 }).success).toBe(true);
    expect(startFocusSchema.safeParse({ ...base, durationMin: 51 }).success).toBe(false);
  });
});

it("liste les sept derniers jours, y compris au changement d'heure", () => {
  expect(lastSevenDays("2027-03-30")).toEqual([
    "2027-03-24", "2027-03-25", "2027-03-26", "2027-03-27", "2027-03-28", "2027-03-29", "2027-03-30",
  ]);
});
