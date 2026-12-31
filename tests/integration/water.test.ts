import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { alice, bob, session, startTestDb } from "./setup";

let database: Awaited<ReturnType<typeof startTestDb>>;
let dal: typeof import("@/server/dal/water");
let settings: typeof import("@/server/dal/settings");

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T09:00:00Z") });
  database = await startTestDb(5443);
  dal = await import("@/server/dal/water");
  settings = await import("@/server/dal/settings");
});

beforeEach(async () => {
  vi.setSystemTime(new Date("2027-01-05T09:00:00Z"));
  await database.db.waterDay.deleteMany();
  session.user = alice;
  await settings.getSettings();
});

afterAll(async () => {
  await database?.stop();
  vi.useRealTimers();
});

it("additionne des ajouts simultanés sans en perdre", async () => {
  await Promise.all(Array.from({ length: 20 }, () => dal.addWater(1)));
  expect(await dal.getTodayWater()).toBe(500);
});

it("ne descend pas sous zéro, y compris le premier geste de la journée", async () => {
  await dal.addWater(-1);
  expect(await dal.getTodayWater()).toBe(0);
  await dal.addWater(2);
  await dal.addWater(-1);
  expect(await dal.getTodayWater()).toBe(25);
});

it("utilise la taille de verre enregistrée", async () => {
  await settings.updateSettings({ glassCl: 40 });
  await dal.addWater(3);
  expect(await dal.getTodayWater()).toBe(120);
  await settings.updateSettings({ glassCl: 25 });
});

it("sépare les utilisateurs", async () => {
  await dal.addWater(3);
  session.user = bob;
  expect(await dal.getTodayWater()).toBe(0);
  await dal.addWater(1);
  await dal.addWater(-1);
  session.user = alice;
  expect(await dal.getTodayWater()).toBe(75);
  session.user = null;
  await expect(dal.addWater(1)).rejects.toThrow("redirect:/connexion");
});

it("repart de zéro à minuit chez l'utilisateur", async () => {
  await dal.addWater(2);
  vi.setSystemTime(new Date("2027-01-05T22:59:00Z"));
  expect(await dal.getTodayWater()).toBe(50);
  vi.setSystemTime(new Date("2027-01-05T23:00:00Z"));
  expect(await dal.getTodayWater()).toBe(0);
});
