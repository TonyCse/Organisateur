import { afterAll, beforeAll, expect, it } from "vitest";
import { alice, bob, session, startTestDb } from "./setup";

let database: Awaited<ReturnType<typeof startTestDb>>;
let dal: typeof import("@/server/dal/settings");

beforeAll(async () => {
  database = await startTestDb(5441);
  dal = await import("@/server/dal/settings");
});

afterAll(() => database?.stop());

it("crée les réglages par défaut à la première visite", async () => {
  session.user = alice;
  expect(await dal.getSettings()).toEqual({
    firstName: "Alice",
    scene: "AUTO",
    timezone: null,
    waterGoalCl: 200,
    glassCl: 25,
  });
});

it("ne modifie que les réglages de l'utilisateur connecté", async () => {
  session.user = bob;
  await dal.getSettings();
  await dal.updateSettings({ scene: "NIGHT" });
  session.user = alice;
  expect((await dal.getSettings()).scene).toBe("AUTO");
});

it("n'écrase pas un fuseau déjà connu", async () => {
  session.user = alice;
  await dal.initTimezone("Asia/Tokyo");
  await dal.initTimezone("Europe/Paris");
  expect((await dal.getSettings()).timezone).toBe("Asia/Tokyo");
});

it("renvoie vers la connexion sans session ou avec une adresse retirée", async () => {
  session.user = null;
  await expect(dal.getSettings()).rejects.toThrow("redirect:/connexion");
  session.user = { ...alice, email: "retiree@exemple.fr" };
  await expect(dal.updateSettings({ scene: "DAY" })).rejects.toThrow("redirect:/connexion");
});

it("la base refuse deux sessions de focus actives pour un même utilisateur", async () => {
  const create = () =>
    database.db.focusSession.create({
      data: {
        id: crypto.randomUUID(),
        userId: "alice",
        durationMin: 25,
        startedAt: new Date(),
        endsAt: new Date(),
        status: "RUNNING",
      },
    });
  await create();
  await expect(create()).rejects.toThrow();
});
