import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { alice, bob, session, startTestDb } from "./setup";

let database: Awaited<ReturnType<typeof startTestDb>>;
let dal: typeof import("@/server/dal/tasks");

const task = (title: string, date: string | null = "2027-01-05", timeMin: number | null = null) => ({
  id: crypto.randomUUID(),
  title,
  date,
  timeMin,
});
const titles = async () => (await dal.listTodayTasks()).map((t) => t.title).sort();

beforeAll(async () => {
  // Seule l'horloge est simulée : la base a besoin de vrais minuteurs.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T09:00:00Z") });
  database = await startTestDb(5442);
  dal = await import("@/server/dal/tasks");
});

beforeEach(async () => {
  vi.setSystemTime(new Date("2027-01-05T09:00:00Z"));
  await database.db.task.deleteMany();
  session.user = alice;
});

afterAll(async () => {
  await database?.stop();
  vi.useRealTimers();
});

describe("isolation entre utilisateurs", () => {
  it("Bob ne peut ni lire, ni modifier, ni supprimer, ni restaurer une tâche d'Alice", async () => {
    const secret = task("Secret d'Alice");
    await dal.createTasks([secret]);

    session.user = bob;
    expect(await dal.listTodayTasks()).toEqual([]);
    expect(await dal.listWeekTasks("2027-01-04")).toEqual([]);
    expect(await dal.listAllTasks()).toEqual([]);
    expect(await dal.updateTask({ id: secret.id, title: "Piraté", done: true })).toBe(false);
    expect(await dal.deleteTask(secret.id)).toBe(false);

    session.user = alice;
    expect(await dal.listTodayTasks()).toMatchObject([{ title: "Secret d'Alice", doneOn: null }]);
    await dal.deleteTask(secret.id);

    session.user = bob;
    expect(await dal.restoreTask(secret.id)).toBe(false);
    session.user = alice;
    expect(await dal.listTodayTasks()).toEqual([]);
  });

  it("Bob ne peut pas écraser une tâche d'Alice en réutilisant son identifiant", async () => {
    const original = task("Original");
    await dal.createTasks([original]);
    session.user = bob;
    await dal.createTasks([{ ...original, title: "Remplacé" }]);
    expect(await dal.listTodayTasks()).toEqual([]);
    session.user = alice;
    expect(await titles()).toEqual(["Original"]);
  });

  it("sans session, rien ne passe", async () => {
    session.user = null;
    await expect(dal.listTodayTasks()).rejects.toThrow("redirect:/connexion");
    await expect(dal.createTasks([task("x")])).rejects.toThrow("redirect:/connexion");
  });
});

it("liste le jour et les retards, sans le futur ni les tâches sans date", async () => {
  const old = task("Ancienne faite", "2027-01-02");
  await dal.createTasks([
    task("Aujourd'hui"), task("En retard", "2027-01-03"), old,
    task("Demain", "2027-01-06"), task("Sans date", null),
  ]);
  await dal.updateTask({ id: old.id, done: true });
  expect(await titles()).toEqual(["Ancienne faite", "Aujourd'hui", "En retard"]);

  // Le lendemain, la tâche faite la veille disparaît.
  vi.setSystemTime(new Date("2027-01-06T09:00:00Z"));
  expect(await titles()).toEqual(["Aujourd'hui", "Demain", "En retard"]);
});

it("change de jour à minuit chez l'utilisateur, pas en UTC", async () => {
  await dal.createTasks([task("Le 6", "2027-01-06")]);
  vi.setSystemTime(new Date("2027-01-05T22:59:00Z"));
  expect(await titles()).toEqual([]);
  vi.setSystemTime(new Date("2027-01-05T23:00:00Z"));
  expect(await titles()).toEqual(["Le 6"]);
});

it("conserve le jour civil et l'heure à l'aller-retour", async () => {
  await dal.createTasks([task("Banque", "2027-01-05", 855)]);
  expect(await dal.listTodayTasks()).toMatchObject([{ date: "2027-01-05", timeMin: 855 }]);
});

it("un renvoi ne crée pas de doublon", async () => {
  const once = task("Une fois");
  await dal.createTasks([once]);
  await dal.createTasks([once]);
  expect(await titles()).toEqual(["Une fois"]);
});

it("supprime, restaure, puis purge après un jour", async () => {
  const [a, b] = [task("A"), task("B")];
  await dal.createTasks([a, b]);
  await dal.deleteTask(a.id);
  expect(await titles()).toEqual(["B"]);
  await dal.restoreTask(a.id);
  expect(await titles()).toEqual(["A", "B"]);

  await dal.deleteTask(a.id);
  vi.setSystemTime(new Date("2027-01-06T10:00:00Z"));
  await dal.deleteTask(b.id);
  expect(await dal.restoreTask(a.id)).toBe(false);
  expect(await dal.restoreTask(b.id)).toBe(true);
});

describe("semaine et liste complète", () => {
  it("la semaine s'arrête au dimanche, la liste complète contient tout sauf les supprimées", async () => {
    const removed = task("Supprimée");
    await dal.createTasks([
      task("Dimanche d'avant", "2027-01-03"),
      task("Lundi", "2027-01-04"),
      task("Dimanche", "2027-01-10"),
      task("Lundi d'après", "2027-01-11"),
      task("Sans date", null),
      removed,
    ]);
    await dal.deleteTask(removed.id);

    const week = await dal.listWeekTasks("2027-01-04");
    expect(week.map((t) => t.title).sort()).toEqual(["Dimanche", "Lundi"]);
    expect(await dal.listAllTasks()).toHaveLength(5);
  });

  it("refuse les visiteurs non connectés", async () => {
    session.user = null;
    await expect(dal.listWeekTasks("2027-01-04")).rejects.toThrow();
    await expect(dal.listAllTasks()).rejects.toThrow();
  });
});
