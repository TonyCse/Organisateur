import { afterAll, beforeAll, expect, it } from "vitest";
import { alice, bob, session, startTestDb } from "./setup";

let database: Awaited<ReturnType<typeof startTestDb>>;
let account: typeof import("@/server/dal/account");
let background: typeof import("@/server/dal/background");
let tasks: typeof import("@/server/dal/tasks");

const image = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);

beforeAll(async () => {
  database = await startTestDb(5445);
  account = await import("@/server/dal/account");
  background = await import("@/server/dal/background");
  tasks = await import("@/server/dal/tasks");
});

afterAll(() => database?.stop());

it("chacun ne voit et ne retire que son image de fond", async () => {
  session.user = alice;
  await background.saveBackground(image, 0.4);
  expect(await background.getBackground()).toMatchObject({ veil: 0.4 });
  expect([...((await background.readBackground()) ?? [])]).toEqual([...image]);

  session.user = bob;
  expect(await background.getBackground()).toBeNull();
  expect(await background.readBackground()).toBeNull();
  expect(await background.hideBackground(true)).toBe(false);
  await background.purgeBackground();

  session.user = alice;
  expect(await background.getBackground()).not.toBeNull();
});

it("retirer l'image s'annule tant qu'elle n'est pas purgée", async () => {
  session.user = alice;
  await background.hideBackground(true);
  expect(await background.getBackground()).toBeNull();
  expect(await background.readBackground()).toBeNull();
  await background.hideBackground(false);
  await background.purgeBackground();
  expect(await background.getBackground()).not.toBeNull();
});

it("l'export ne contient que mes données, sans jeton ni identifiant interne", async () => {
  await database.db.account.create({
    data: {
      userId: "alice",
      type: "oauth",
      provider: "github",
      providerAccountId: "1",
      access_token: "jeton-secret",
    },
  });
  const make = (title: string) => ({
    id: crypto.randomUUID(),
    title,
    date: "2027-01-05",
    timeMin: 540,
  });
  session.user = bob;
  await tasks.createTasks([make("Secret de Bob")]);
  session.user = alice;
  await tasks.createTasks([make("Dentiste")]);

  const data = await account.exportAccount();
  expect(data.tasks).toMatchObject([{ title: "Dentiste", date: "2027-01-05", timeMin: 540 }]);
  const text = JSON.stringify(data);
  expect(text).not.toContain("Secret de Bob");
  expect(text).not.toContain("jeton-secret");
  expect(text).not.toContain("userId");
});

it("supprimer mon compte efface tout le mien et rien chez les autres", async () => {
  session.user = alice;
  await account.deleteAccount();
  expect(await database.db.user.count({ where: { id: "alice" } })).toBe(0);
  expect(await database.db.task.count({ where: { userId: "alice" } })).toBe(0);
  expect(await database.db.background.count()).toBe(0);
  expect(await database.db.account.count()).toBe(0);
  expect(await database.db.task.count({ where: { userId: "bob" } })).toBe(1);
});

it("refuse les visiteurs non connectés", async () => {
  session.user = null;
  await expect(account.exportAccount()).rejects.toThrow("redirect:/connexion");
  await expect(account.deleteAccount()).rejects.toThrow("redirect:/connexion");
  await expect(background.getBackground()).rejects.toThrow("redirect:/connexion");
  await expect(background.saveBackground(image, 0)).rejects.toThrow("redirect:/connexion");
});
