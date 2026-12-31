import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PageTitle } from "@/components/page-title";
import { app } from "@/config/app";
import { AccountSettings } from "@/features/settings/account-settings";
import { BackgroundSettings } from "@/features/settings/background-settings";
import { ProfileSettings } from "@/features/settings/profile-settings";
import { ScenePicker } from "@/features/settings/scene-picker";
import { ThemePicker } from "@/features/settings/theme-picker";
import { WaterSettings } from "@/features/settings/water-settings";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { getBackground } from "@/server/dal/background";
import { getSettings } from "@/server/dal/settings";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const [settings, background] = await Promise.all([getSettings(), getBackground()]);
  const timezone = settings.timezone ?? app.defaultTimezone;
  // Le navigateur peut avoir transmis un ancien nom, absent de la liste.
  const timezones = [...new Set([...Intl.supportedValuesOf("timeZone"), timezone])].sort();

  return (
    <>
      <PageTitle>Réglages</PageTitle>
      <div className="mt-10 grid max-w-2xl gap-5">
        <ProfileSettings
          firstName={settings.firstName}
          timezone={timezone}
          timezones={timezones}
        />
        <ThemePicker value={parseTheme((await cookies()).get(THEME_COOKIE)?.value)} />
        <ScenePicker value={settings.scene} />
        <BackgroundSettings active={background !== null} />
        <WaterSettings waterGoalCl={settings.waterGoalCl} glassCl={settings.glassCl} />
        <AccountSettings />
      </div>
    </>
  );
}
