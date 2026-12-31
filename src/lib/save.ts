import type { ActionResult } from "@/server/actions/result";

/** Appelle une Server Action et traduit une coupure réseau en erreur lisible. */
export async function save(action: Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action;
  } catch {
    return { ok: false, error: "Connexion perdue. Rien n'a été enregistré." };
  }
}
