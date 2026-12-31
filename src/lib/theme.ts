export const THEME_COOKIE = "theme";

/** « system » suit le réglage de l'appareil. */
export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

export function parseTheme(value: string | undefined): Theme {
  return themes.find((theme) => theme === value) ?? "system";
}
