"use client";

import { useOptimistic } from "react";
import { Stepper } from "@/components/stepper";
import { useSave } from "@/hooks/use-save";
import { formatVolume, glassLimits, goalLimits } from "@/lib/water";
import { saveSettings } from "@/server/actions/settings";

type Values = { waterGoalCl: number; glassCl: number };

export function WaterSettings(saved: Values) {
  const [values, change] = useOptimistic(saved, (current, patch: Partial<Values>) => ({
    ...current,
    ...patch,
  }));
  const save = useSave();

  const update = (patch: Partial<Values>) =>
    save(
      () => change(patch),
      () => saveSettings(patch),
    );

  return (
    <section
      id="eau"
      aria-labelledby="reglage-eau"
      className="glass grid scroll-mt-6 gap-4 rounded-panel p-6"
    >
      <h2 id="reglage-eau" className="text-lg font-medium">
        Eau
      </h2>
      <Stepper
        label="Objectif du jour"
        value={values.waterGoalCl}
        text={formatVolume(values.waterGoalCl)}
        {...goalLimits}
        onChange={(waterGoalCl) => update({ waterGoalCl })}
      />
      <Stepper
        label="Taille du verre"
        value={values.glassCl}
        text={formatVolume(values.glassCl)}
        {...glassLimits}
        onChange={(glassCl) => update({ glassCl })}
      />
    </section>
  );
}
