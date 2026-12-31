import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // La base n'est accessible que par la couche d'accès aux données.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/dal/**", "src/server/auth.ts", "src/server/db.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/server/db", "**/generated/prisma/client"],
              message: "Passe par src/server/dal.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "next-env.d.ts", "src/generated/**"]),
]);
