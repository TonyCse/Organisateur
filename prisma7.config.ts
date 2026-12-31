import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile();
} catch {
  // Pas de fichier .env : les variables viennent de l'environnement (Vercel, CI).
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Connexion directe : le pool de Neon ne convient pas aux migrations.
  // Vide pendant `prisma generate`, qui n'a pas besoin de la base.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
