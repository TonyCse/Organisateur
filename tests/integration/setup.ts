import { vi } from "vitest";
import { startLocalDb } from "../../scripts/local-db.mjs";

type SessionUser = { id: string; email: string; name: string };

export const session: { user: SessionUser | null } = { user: null };
export const alice = { id: "alice", email: "alice@exemple.fr", name: "Alice Martin" };
export const bob = { id: "bob", email: "bob@exemple.fr", name: "Bob" };

vi.mock("@/server/auth", () => ({
  auth: async () => (session.user ? { user: session.user } : null),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

/** Base neuve en mémoire avec Alice et Bob. Un port par fichier de test. */
export async function startTestDb(port: number) {
  const database = await startLocalDb({ port });
  vi.stubEnv("DATABASE_URL", database.url);
  vi.stubEnv("AUTH_SECRET", "x".repeat(32));
  vi.stubEnv("AUTH_GITHUB_ID", "id");
  vi.stubEnv("AUTH_GITHUB_SECRET", "secret");
  vi.stubEnv("ALLOWED_EMAILS", "alice@exemple.fr, bob@exemple.fr");
  const { db } = await import("@/server/db");
  await db.user.createMany({ data: [alice, bob] });
  return {
    db,
    async stop() {
      await db.$disconnect();
      await database.stop();
    },
  };
}
