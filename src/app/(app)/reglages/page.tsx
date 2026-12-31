import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { ScenePicker } from "@/features/settings/scene-picker";
import { WaterSettings } from "@/features/settings/water-settings";
import { signOutUser } from "@/server/actions/session";
import { getSettings } from "@/server/dal/settings";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const { scene, waterGoalCl, glassCl } = await getSettings();
  return (
    <>
      <PageTitle>Réglages</PageTitle>
      <div className="mt-10 grid max-w-2xl gap-5">
        <ScenePicker value={scene} />
        <WaterSettings waterGoalCl={waterGoalCl} glassCl={glassCl} />
        <form action={signOutUser}>
          <button
            type="submit"
            className="glass pressable h-12 rounded-control px-5 font-medium hover:text-ice"
          >
            Se déconnecter
          </button>
        </form>
      </div>
    </>
  );
}
