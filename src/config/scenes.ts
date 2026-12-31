export type SceneId = "dawn" | "day" | "dusk" | "night";

export const sceneIds: readonly SceneId[] = ["dawn", "day", "dusk", "night"];

/**
 * Photos de fond. Pour en ajouter une : déposer le fichier dans
 * public/scenes/ puis remplacer null par son chemin, ex. "/scenes/aube.jpg".
 * Next.js sert l'AVIF ou le WebP à la bonne taille. Sans photo, le paysage
 * dessiné prend le relais.
 */
export const scenePhotos: Record<SceneId, string | null> = {
  dawn: null,
  day: null,
  dusk: null,
  night: null,
};

/** Heure de début de chaque ambiance, en minutes depuis minuit. */
const starts: readonly [number, SceneId][] = [
  [21 * 60, "night"],
  [17 * 60 + 30, "dusk"],
  [9 * 60, "day"],
  [6 * 60, "dawn"],
];

export function sceneAt(minutes: number): SceneId {
  return starts.find(([start]) => minutes >= start)?.[1] ?? "night";
}
