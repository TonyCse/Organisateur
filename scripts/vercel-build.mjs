// Migrations appliquées seulement en production : une préversion ne doit jamais
// modifier le schéma de la base partagée.
import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

if (process.env.VERCEL_ENV === "production") run("npx prisma migrate deploy");
run("npx next build");
