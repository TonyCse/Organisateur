/** Valide les variables d'environnement au démarrage du serveur. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("@/config/env");
}
