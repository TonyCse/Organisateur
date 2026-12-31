import { connection } from "next/server";
import type { ReactNode } from "react";
import { ClockProvider } from "@/components/clock";
import { Nav } from "@/components/nav";
import { Scene } from "@/components/scene";
import { TimezoneSync } from "@/components/timezone-sync";
import { app } from "@/config/app";
import { getSettings } from "@/server/dal/settings";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await connection();
  const settings = await getSettings();

  return (
    <ClockProvider
      // Rendu à la requête : l'heure du serveur est l'instant voulu.
      // eslint-disable-next-line react-hooks/purity
      initialNow={Date.now()}
      timezone={settings.timezone ?? app.defaultTimezone}
    >
      <a
        href="#contenu"
        className="sr-only z-30 rounded-control bg-night px-4 py-3 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Aller au contenu
      </a>
      <Scene setting={settings.scene} />
      <Nav />
      <main
        id="contenu"
        className="px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:pt-14 md:ml-64 md:px-10 md:pb-14"
      >
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
      {settings.timezone === null && <TimezoneSync />}
    </ClockProvider>
  );
}
