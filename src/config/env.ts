import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().startsWith("postgres"),
  AUTH_SECRET: z.string().min(32),
  AUTH_GITHUB_ID: z.string().min(1),
  AUTH_GITHUB_SECRET: z.string().min(1),
  ALLOWED_EMAILS: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.email()).min(1)),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Les noms seulement : jamais les valeurs, qui finiraient dans les journaux.
  const names = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
  throw new Error(`Variables d'environnement invalides : ${names.join(", ")}`);
}

export const env = parsed.data;
