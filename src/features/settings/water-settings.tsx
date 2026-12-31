"use client";

import { useOptimistic, useTransition } from "react";
import { Stepper } from "@/components/stepper";
import { useToast } from "@/components/toast";
import { save } from "@/lib/save";
import { formatVolume, glassLimits, goalLimits } from "@/lib/water";
import { saveSettings } from "@/server/actions/settings";

type Values = { waterGoalCl: number; glassCl: number };

export function WaterSettings(saved: Values) {
  const [values, change] = useOptimistic(saved, (current, patch: Partial<Values>) => ({
    ...current,
    ...patch,
  }));
  const [, startTransition] = useTransition();
  const toast = useToast();

  const update = (patch: Partial<Values>) =>
    startTransition(async () => {
      change(patch);
      const result = await save(saveSettings(patch));
      if (!result.ok) toast({ message: result.error, tone: "error" });
    });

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
