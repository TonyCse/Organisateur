"use client";

import { useOptimistic } from "react";
import { useSave } from "@/hooks/use-save";
import { MAX_FIRST_NAME, type SettingsPatch } from "@/lib/settings-schema";
import { saveSettings } from "@/server/actions/settings";

type Props = { firstName: string; timezone: string; timezones: string[] };

const fieldClass =
  "h-12 w-full min-w-0 rounded-control border border-glass-line bg-hover px-4 text-base";

export function ProfileSettings({ timezones, ...saved }: Props) {
  const [values, change] = useOptimistic(saved, (current, patch: SettingsPatch) => ({
    ...current,
    ...patch,
  }));
  const save = useSave();

  const update = (patch: SettingsPatch) =>
    save(
      () => change(patch),
      () => saveSettings(patch),
    );

  return (
    <section aria-labelledby="reglage-profil" className="glass grid gap-4 rounded-panel p-6">
      <h2 id="reglage-profil" className="text-lg font-medium">
        Profil
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2">
          <span className="font-medium text-ink-soft">Prénom</span>
          <input
            // Remonté si le prénom change ailleurs ou si l'enregistrement échoue.
            key={values.firstName}
            defaultValue={values.firstName}
            maxLength={MAX_FIRST_NAME}
            autoComplete="given-name"
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            onBlur={(event) => {
              const firstName = event.target.value.trim();
              if (firstName !== values.firstName) update({ firstName });
            }}
            className={fieldClass}
          />
        </label>
        <label className="grid min-w-0 gap-2">
          <span className="font-medium text-ink-soft">Fuseau horaire</span>
          <select
            value={values.timezone}
            onChange={(event) => update({ timezone: event.target.value })}
            className={`${fieldClass} [&>option]:bg-night`}
          >
            {timezones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
