"use client";

import { useState } from "react";
import { ChoiceGroup } from "@/components/choice-group";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

const options: readonly { value: Theme; label: string }[] = [
  { value: "system", label: "Comme l'appareil" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
];

const YEAR = 31_536_000;

/** Propre à chaque appareil : un cookie, lu par le serveur pour éviter tout éclair au chargement. */
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${YEAR}; samesite=lax`;
}

export function ThemePicker({ value }: { value: Theme }) {
  const [theme, setTheme] = useState(value);
  return (
    <ChoiceGroup
      legend="Apparence"
      name="theme"
      options={options}
      value={theme}
      onChange={(next) => {
        setTheme(next);
        applyTheme(next);
      }}
    />
  );
}
