import "server-only";
import { refresh } from "next/cache";
import type { z } from "zod";
import { requireUser } from "@/server/dal/session";
import type { ActionResult } from "./result";

/**
 * Déroulé commun des Server Actions : session, validation, écriture, puis
 * rafraîchissement. Les détails d'une erreur restent dans les journaux.
 */
export async function runAction<T>(
  schema: z.ZodType<T>,
  input: unknown,
  write: (data: T) => Promise<boolean | void>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Données invalides." };

  try {
    if ((await write(parsed.data)) === false) {
      return { ok: false, error: "Cet élément n'existe plus." };
    }
  } catch (error) {
    console.error(`Action ${write.name || "anonyme"}`, error);
    return { ok: false, error: "Enregistrement impossible. Réessaie." };
  }
  refresh();
  return { ok: true };
}
