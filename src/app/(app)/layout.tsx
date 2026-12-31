import { connection } from "next/server";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { ClockProvider } from "@/components/clock";
import { KeepFresh } from "@/components/keep-fresh";
import { Nav } from "@/components/nav";
import { Providers } from "@/components/providers";
import { Scene } from "@/components/scene";
import { Shortcuts } from "@/components/shortcuts";
import { TimezoneSync } from "@/components/timezone-sync";
import { FocusProvider } from "@/features/focus/focus-provider";
import { getBackground } from "@/server/dal/background";
import { getActiveFocus } from "@/server/dal/focus";
import { getSettings, getTimezone } from "@/server/dal/settings";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await connection();
  const [settings, focus, background] = await Promise.all([
    getSettings(),
    getActiveFocus(),
    getBackground(),
  ]);

  return (
    <ClockProvider
      // Rendu à la requête : l'heure du serveur est l'instant voulu.
      // eslint-disable-next-line react-hooks/purity
      initialNow={Date.now()}
      timezone={await getTimezone()}
    >
      <Providers>
        <a
          href="#contenu"
          className="sr-only z-30 rounded-control bg-night px-4 py-3 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Aller au contenu
        </a>
        <Scene setting={settings.scene} background={background} />
        <FocusProvider session={focus}>
          <AppShell>
            <Nav />
            <main
              id="contenu"
              className="px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:pt-12 md:ml-64 md:px-10 md:pb-6"
            >
              <div className="mx-auto max-w-[90rem]">{children}</div>
            </main>
          </AppShell>
        </FocusProvider>
        {settings.timezone === null && <TimezoneSync />}
        <KeepFresh />
        <Shortcuts />
      </Providers>
    </ClockProvider>
  );
}
