// Postgres embarqué (PGlite) pour travailler sans Neon ni Docker.
// Usage direct : npm run db:local. Les tests s'en servent en mémoire.
import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../prisma/migrations/", import.meta.url);

export async function startLocalDb({ dataDir, port }) {
  const pg = await PGlite.create(dataDir);
  await pg.exec("CREATE TABLE IF NOT EXISTS _local_migrations (name text PRIMARY KEY)");
  const { rows } = await pg.query("SELECT name FROM _local_migrations");
  const done = new Set(rows.map((row) => row.name));

  const entries = await readdir(migrations, { withFileTypes: true });
  const names = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
  for (const name of names) {
    if (done.has(name)) continue;
    const sql = await readFile(new URL(`${name}/migration.sql`, migrations), "utf8");
    await pg.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query("INSERT INTO _local_migrations VALUES ($1)", [name]);
    });
  }

  const server = new PGLiteSocketServer({ db: pg, host: "127.0.0.1", port, maxConnections: 20 });
  await server.start();
  return {
    pg,
    url: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`,
    async stop() {
      await server.stop();
      await pg.close();
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { url } = await startLocalDb({ dataDir: ".local-db", port: 5439 });
  console.log(`Base locale prête.\nDATABASE_URL="${url}"`);
}
