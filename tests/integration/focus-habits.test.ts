import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { alice, bob, session, startTestDb } from "./setup";

let database: Awaited<ReturnType<typeof startTestDb>>;
let habits: typeof import("@/server/dal/habits");
let focus: typeof import("@/server/dal/focus");
let tasks: typeof import("@/server/dal/tasks");

const uuid = () => crypto.randomUUID();
const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T09:00:00Z") });
  database = await startTestDb(5444);
  habits = await import("@/server/dal/habits");
  focus = await import("@/server/dal/focus");
  tasks = await import("@/server/dal/tasks");
});

beforeEach(async () => {
  at("2027-01-05T09:00:00Z");
  await database.db.habit.deleteMany();
  await database.db.focusSession.deleteMany();
  session.user = alice;
});

afterAll(async () => {
  await database?.stop();
  vi.useRealTimers();
});

describe("rituels", () => {
  it("coche aujourd'hui, garde sept jours, décoche", async () => {
    const id = uuid();
    await habits.createHabit({ id, title: "Lire" });
    await habits.checkHabit({ id, done: true });
    await habits.checkHabit({ id, done: true });
    at("2027-01-06T09:00:00Z");
    await habits.checkHabit({ id, done: true });
    expect((await habits.listHabits())[0]?.days.sort()).toEqual(["2027-01-05", "2027-01-06"]);
    await habits.checkHabit({ id, done: false });
    expect((await habits.listHabits())[0]?.days).toEqual(["2027-01-05"]);
    at("2027-01-12T09:00:00Z");
    expect((await habits.listHabits())[0]?.days).toEqual([]);
  });

  it("réordonne, renomme et archive", async () => {
    const [a, b] = [uuid(), uuid()];
    await habits.createHabit({ id: a, title: "A" });
    await habits.createHabit({ id: b, title: "B" });
    await habits.reorderHabits([b, a]);
    await habits.updateHabit({ id: a, title: "A2", archived: true });
    expect(await habits.listHabits()).toMatchObject([
      { title: "B", archived: false },
      { title: "A2", archived: true },
    ]);
  });

  it("restent invisibles et intouchables pour un autre utilisateur", async () => {
    const [mine, his] = [uuid(), uuid()];
    await habits.createHabit({ id: mine, title: "Privé" });
    session.user = bob;
    await habits.createHabit({ id: his, title: "Bob" });
    expect((await habits.listHabits()).map((h) => h.title)).toEqual(["Bob"]);
    expect(await habits.updateHabit({ id: mine, title: "Piraté" })).toBe(false);
    expect(await habits.checkHabit({ id: mine, done: true })).toBe(false);
    await habits.reorderHabits([his, mine]);
    // Même en contournant le code, la base refuse le pointage croisé.
    await expect(
      database.db.habitLog.create({
        data: { habitId: mine, userId: "bob", date: new Date("2027-01-05") },
      }),
    ).rejects.toThrow();
    session.user = alice;
    expect(await habits.listHabits()).toMatchObject([{ title: "Privé", position: 1, days: [] }]);
  });
});

describe("focus", () => {
  it("survit à un rechargement et se clôt seul une fois l'heure passée", async () => {
    const id = uuid();
    await focus.startFocus({ id, durationMin: 25, taskId: null });
    at("2027-01-05T09:10:00Z");
    expect(await focus.getActiveFocus()).toMatchObject({
      id, status: "RUNNING", endsAt: Date.parse("2027-01-05T09:25:00Z"),
    });
    at("2027-01-05T10:00:00Z");
    expect(await focus.getActiveFocus()).toBeNull();
    expect((await database.db.focusSession.findFirst())?.status).toBe("COMPLETED");
  });

  it("met en pause puis reprend avec le temps restant", async () => {
    const id = uuid();
    await focus.startFocus({ id, durationMin: 50, taskId: null });
    at("2027-01-05T09:20:00Z");
    expect(await focus.pauseFocus(id)).toBe(true);
    expect(await focus.pauseFocus(id)).toBe(false);
    at("2027-01-05T12:00:00Z");
    expect(await focus.getActiveFocus()).toMatchObject({ status: "PAUSED", remainingSec: 1800 });
    await focus.resumeFocus(id);
    expect((await focus.getActiveFocus())?.endsAt).toBe(Date.parse("2027-01-05T12:30:00Z"));
  });

  it("n'a qu'une session active et refuse une fin prématurée", async () => {
    const [first, second] = [uuid(), uuid()];
    await focus.startFocus({ id: first, durationMin: 25, taskId: null });
    await focus.startFocus({ id: second, durationMin: 90, taskId: null });
    await focus.finishFocus(second);
    expect((await focus.getActiveFocus())?.id).toBe(second);
    await focus.stopFocus(second);
    expect(await focus.getActiveFocus()).toBeNull();
  });

  it("ne révèle ni la session ni la tâche d'un autre", async () => {
    const [taskId, id] = [uuid(), uuid()];
    await tasks.createTasks([{ id: taskId, title: "Secret", date: null, timeMin: null }]);
    await focus.startFocus({ id, durationMin: 25, taskId });
    expect((await focus.getActiveFocus())?.taskTitle).toBe("Secret");
    session.user = bob;
    expect(await focus.getActiveFocus()).toBeNull();
    expect(await focus.pauseFocus(id)).toBe(false);
    await focus.stopFocus(id);
    await focus.startFocus({ id: uuid(), durationMin: 25, taskId });
    expect((await focus.getActiveFocus())?.taskTitle).toBeNull();
    session.user = alice;
    expect((await focus.getActiveFocus())?.id).toBe(id);
  });
});
