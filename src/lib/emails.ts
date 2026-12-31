export type GitHubEmail = { email: string; primary: boolean; verified: boolean };

export function isAllowed(
  email: string | null | undefined,
  allowed: readonly string[],
): boolean {
  return !!email && allowed.includes(email.toLowerCase());
}

/**
 * Adresse à retenir pour un compte GitHub. Seules les adresses vérifiées
 * comptent : sinon il suffirait d'en déclarer une autorisée pour entrer.
 */
export function pickEmail(
  emails: readonly GitHubEmail[],
  allowed: readonly string[],
): string | null {
  const verified = emails.filter((e) => e.verified);
  const match =
    verified.find((e) => isAllowed(e.email, allowed)) ??
    verified.find((e) => e.primary);
  return match?.email.toLowerCase() ?? null;
}
