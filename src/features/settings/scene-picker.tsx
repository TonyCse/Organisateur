"use client";

import { useOptimistic } from "react";
import { ChoiceGroup } from "@/components/choice-group";
import { useSave } from "@/hooks/use-save";
import type { SceneSetting } from "@/lib/settings-schema";
import { saveSettings } from "@/server/actions/settings";

const options: readonly { value: SceneSetting; label: string }[] = [
  { value: "AUTO", label: "Selon l'heure" },
  { value: "DAWN", label: "Aube" },
  { value: "DAY", label: "Jour" },
  { value: "DUSK", label: "Crépuscule" },
  { value: "NIGHT", label: "Nuit" },
];

export function ScenePicker({ value }: { value: SceneSetting }) {
  const [selected, setSelected] = useOptimistic(value);
  const save = useSave();

  const choose = (scene: SceneSetting) =>
    save(
      () => setSelected(scene),
      () => saveSettings({ scene }),
    );

  return (
    <ChoiceGroup
      legend="Ambiance"
      name="scene"
      options={options}
      value={selected}
      onChange={choose}
    />
  );
}
