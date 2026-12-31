"use client";

import { useOptimistic } from "react";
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
    <fieldset className="glass rounded-panel p-6">
      <legend className="float-left mb-4 w-full text-lg font-medium">Ambiance</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="pressable flex h-11 cursor-pointer items-center rounded-control border border-glass-line px-4 text-ink-soft hover:bg-hover has-checked:bg-selected has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name="scene"
              className="sr-only"
              checked={selected === option.value}
              onChange={() => choose(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
