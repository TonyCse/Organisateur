import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClockProvider } from "@/components/clock";
import { GitHubIcon } from "@/components/icons";
import { Scene } from "@/components/scene";
import { app } from "@/config/app";
import { signInWithGitHub } from "@/server/actions/session";
import { getCurrentUser } from "@/server/dal/session";

export const metadata: Metadata = { title: "Connexion" };

export default async function SignInPage({ searchParams }: PageProps<"/connexion">) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <ClockProvider
      // Rendu à la requête : l'heure du serveur est l'instant voulu.
      // eslint-disable-next-line react-hooks/purity
      initialNow={Date.now()}
      timezone={app.defaultTimezone}
    >
      <Scene setting="AUTO" background={null} />
      <main className="grid min-h-dvh place-items-center px-5 py-10">
        <div className="glass w-full max-w-md animate-enter rounded-panel p-8">
          <h1 className="text-5xl font-extralight tracking-tight">{app.name}</h1>
          {error && (
            <p role="alert" className="mt-6 text-alert">
              {error === "AccessDenied"
                ? "Aucune adresse vérifiée de ce compte GitHub n'est autorisée."
                : "La connexion a échoué. Réessaie."}
            </p>
          )}
          <form action={signInWithGitHub} className="mt-10">
            <button
              type="submit"
              className="pressable flex h-12 w-full items-center justify-center gap-3 rounded-control bg-ink font-semibold text-night"
            >
              <GitHubIcon />
              Continuer avec GitHub
            </button>
          </form>
        </div>
      </main>
    </ClockProvider>
  );
}
