import type { DndContextProps, UniqueIdentifier } from "@dnd-kit/core";

/** Consignes et annonces en français pour les lecteurs d'écran. */
export function dragAccessibility(
  name: (id: UniqueIdentifier) => string,
): NonNullable<DndContextProps["accessibility"]> {
  return {
    screenReaderInstructions: {
      draggable:
        "Appuie sur Espace pour saisir, sur les flèches pour déplacer, sur Espace pour déposer, sur Échap pour annuler.",
    },
    announcements: {
      onDragStart: ({ active }) => `${name(active.id)} saisi.`,
      onDragOver: ({ active, over }) =>
        over ? `${name(active.id)} au-dessus de ${name(over.id)}.` : undefined,
      onDragEnd: ({ active, over }) =>
        over ? `${name(active.id)} déposé sur ${name(over.id)}.` : `${name(active.id)} reposé.`,
      onDragCancel: ({ active }) => `Déplacement annulé, ${name(active.id)} n'a pas bougé.`,
    },
  };
}
