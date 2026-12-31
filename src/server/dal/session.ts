import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/config/env";
import { isAllowed } from "@/lib/emails";
import { auth } from "@/server/auth";

export type CurrentUser = { id: string; name: string | null };

/**
 * Utilisateur de la session, ou null. La liste des adresses est relue à chaque
 * requête : retirer une adresse coupe l'accès sans attendre l'expiration.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const user = (await auth())?.user;
  if (!user?.id || !isAllowed(user.email, env.ALLOWED_EMAILS)) return null;
  return { id: user.id, name: user.name ?? null };
});

/** À appeler en tête de chaque fonction de la couche d'accès aux données. */
export async function requireUser(): Promise<CurrentUser> {
  return (await getCurrentUser()) ?? redirect("/connexion");
}
