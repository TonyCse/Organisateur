import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { startLocalDb } from "../../scripts/local-db.mjs";

const session = vi.hoisted(() => ({
  user: null as { id: string; email: string; name: string } | null,
}));

vi.mock("@/server/auth", () => ({
  auth: async () => (session.user ? { user: session.user } : null),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const alice = { id: "alice", email: "alice@exemple.fr", name: "Alice Martin" };
const bob = { id: "bob", email: "bob@exemple.fr", name: "Bob" };

let database: Awaited<ReturnType<typeof startLocalDb>>;
let dal: typeof import("@/server/dal/settings");
let db: typeof import("@/server/db").db;

beforeAll(async () => {
  database = await startLocalDb({ port: 5441 });
  vi.stubEnv("DATABASE_URL", database.url);
  vi.stubEnv("AUTH_SECRET", "x".repeat(32));
  vi.stubEnv("AUTH_GITHUB_ID", "id");
  vi.stubEnv("AUTH_GITHUB_SECRET", "secret");
  vi.stubEnv("ALLOWED_EMAILS", "alice@exemple.fr, bob@exemple.fr");
  ({ db } = await import("@/server/db"));
  dal = await import("@/server/dal/settings");
  await db.user.createMany({ data: [alice, bob] });
});

afterAll(async () => {
  await db?.$disconnect();
  await database?.stop();
});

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
    db.focusSession.create({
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
