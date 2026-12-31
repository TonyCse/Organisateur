/** Ressorts partagés : durée perçue entre 200 et 700 ms. */
export const springs = {
  /** Vol des étiquettes vers la liste */
  fly: { type: "spring", visualDuration: 0.55, bounce: 0.18 },
  /** Réorganisation d'une liste */
  move: { type: "spring", visualDuration: 0.4, bounce: 0.12 },
  /** Apparition d'un petit élément */
  pop: { type: "spring", visualDuration: 0.25, bounce: 0.25 },
} as const;

export const fadeOut = { duration: 0.2 } as const;

/** Fondu d'une ambiance à l'autre */
export const sceneFade = { duration: 0.7, ease: "linear" } as const;
