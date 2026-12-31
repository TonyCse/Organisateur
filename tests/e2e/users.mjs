// Un compte par parcours et par taille d'écran : les tests tournent en parallèle
// sans se gêner. Ces sessions n'existent que dans la base en mémoire du test.
const journeys = ["taches", "eau", "rituels", "focus", "semaine", "reglages", "compte"];
const devices = ["ordinateur", "telephone"];

export const users = journeys.flatMap((journey) =>
  devices.map((device) => {
    const id = `${journey}-${device}`;
    return { id, name: "Camille Test", email: `${id}@exemple.fr`, token: `session-${id}` };
  }),
);
