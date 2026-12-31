// Base neuve en mémoire, comptes de test, puis application construite et lancée.
import { spawn, spawnSync } from "node:child_process";
import { startLocalDb } from "../../scripts/local-db.mjs";
import { users } from "./users.mjs";

const port = process.argv[2];
const database = await startLocalDb({ port: 5446 });
const expires = new Date(Date.now() + 86_400_000);
for (const { id, name, email, token } of users) {
  await database.pg.query(
    `INSERT INTO "User" (id, name, email, "updatedAt") VALUES ($1, $2, $3, now())`,
    [id, name, email],
  );
  await database.pg.query(
    `INSERT INTO "Session" ("sessionToken", "userId", expires) VALUES ($1, $2, $3)`,
    [token, id, expires],
  );
  // Fuseau déjà connu : la première visite n'envoie pas de requête en plus.
  await database.pg.query(
    `INSERT INTO "Settings" ("userId", "firstName", timezone) VALUES ($1, 'Camille', 'Europe/Paris')`,
    [id],
  );
}

const env = {
  ...process.env,
  DATABASE_URL: database.url,
  AUTH_SECRET: "x".repeat(32),
  AUTH_GITHUB_ID: "test",
  AUTH_GITHUB_SECRET: "test",
  AUTH_TRUST_HOST: "true",
  ALLOWED_EMAILS: users.map((user) => user.email).join(","),
};
const next = "node_modules/next/dist/bin/next";
const build = spawnSync(process.execPath, [next, "build"], { env, stdio: "inherit" });
if (build.status !== 0) process.exit(1);

const server = spawn(process.execPath, [next, "start", "-p", port], { env, stdio: "inherit" });
const stop = () => {
  server.kill();
  process.exit();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
server.on("exit", (code) => process.exit(code ?? 1));
