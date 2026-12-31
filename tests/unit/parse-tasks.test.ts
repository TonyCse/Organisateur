import { describe, expect, it } from "vitest";
import { parseTasks } from "@/lib/parse-tasks";

// Jeudi 31 décembre 2026, 10:00 à Paris
const NOW = new Date("2026-12-31T09:00:00Z");
const TODAY = "2026-12-31";
const TOMORROW = "2027-01-01";

/** Une ligne par tâche : « titre | jour | heure ». */
const parse = (text: string, now = NOW, tz = "Europe/Paris") =>
  parseTasks(text, now, tz).map(({ title, date, timeMin }) => {
    const time =
      timeMin === null
        ? "-"
        : `${String(Math.floor(timeMin / 60)).padStart(2, "0")}:${String(timeMin % 60).padStart(2, "0")}`;
    return `${title} | ${date ?? "-"} | ${time}`;
  });

describe("cas du cahier des charges", () => {
  it.each([
    ["demain dentiste à 9h, courses", [`Dentiste | ${TOMORROW} | 09:00`, `Courses | ${TOMORROW} | -`]],
    ["méditer pendant 1h", [`Méditer pendant 1h | ${TODAY} | -`]],
    ["acheter 2,5 kg de farine", [`Acheter 2,5 kg de farine | ${TODAY} | -`]],
    ["le 5 janvier rdv banque à 14:15", ["Rdv banque | 2027-01-05 | 14:15"]],
    [
      "relancer Karim à 18h30, sport à 20h, demain envoyer le devis",
      [`Relancer Karim | ${TODAY} | 18:30`, `Sport | ${TODAY} | 20:00`, `Envoyer le devis | ${TOMORROW} | -`],
    ],
  ])("%s", (text, expected) => expect(parse(text)).toEqual(expected));
});

describe("séparateurs", () => {
  it.each([
    ["a, b; c\nd puis e", ["A", "B", "C", "D", "E"]],
    ["ranger et puis dormir", ["Ranger", "Dormir"]],
    ["dormir depuis le puits", ["Dormir depuis le puits"]],
    ["pain,lait", ["Pain", "Lait"]],
    [" , ;; \n puis ", []],
    ["", []],
  ])("%j", (text, titles) =>
    expect(parseTasks(text, NOW, "Europe/Paris").map((t) => t.title)).toEqual(titles),
  );
});

describe("heures", () => {
  it.each([
    ["sport 18h", "Sport | 18:00"],
    ["sport à 18 h 30", "Sport | 18:30"],
    ["sport à 9:15", "Sport | 09:15"],
    ["9h15 réunion", "Réunion | 09:15"],
    ["manger avec Léa à midi", "Manger avec Léa | 12:00"],
    ["préparer le repas de midi", "Préparer le repas de midi | -"],
    ["appel vers 11h", "Appel | 11:00"],
    // Durées
    ["1h de sport", "1h de sport | -"],
    ["lire 2h", "Lire 2h | -"],
    ["film de 2h à 21h", "Film de 2h | 21:00"],
    ["travailler jusqu'à 18h", "Travailler jusqu'à 18h | -"],
    ["travailler jusqu'à midi", "Travailler jusqu'à midi | -"],
    ["sport 2h à 21h", "Sport 2h | 21:00"],
    ["rappeler dans 2h", "Rappeler dans 2h | -"],
    // Plages : l'heure de début compte, la fin reste lisible
    ["réunion de 9h à 10h30", "Réunion jusqu'à 10h30 | 09:00"],
    ["passer entre 14h et 16h", "Passer jusqu'à 16h | 14:00"],
    // Heures impossibles
    ["code 25h", "Code 25h | -"],
    ["ratio 3:2", "Ratio 3:2 | -"],
    ["sport à 18h75", "Sport à 18h75 | -"],
    ["vol AF18h", "Vol AF18h | -"],
    // Moment de la journée
    ["ce soir à 8h dîner", "Dîner | 20:00"],
    ["cet après-midi à 3h goûter", "Goûter | 15:00"],
    ["ce matin à 8h courir", "Courir | 08:00"],
  ])("%s", (text, expected) =>
    expect(parse(text)).toEqual([expected.replace(" | ", ` | ${TODAY} | `)]),
  );
});

describe("jours", () => {
  it.each([
    ["aujourd'hui courses", TODAY],
    ["aujourd’hui courses", TODAY],
    ["ce soir courses", TODAY],
    ["Demain courses", TOMORROW],
    ["demain soir courses", TOMORROW],
    ["courses pour demain", TOMORROW],
    ["après-demain courses", "2027-01-02"],
    ["apres demain courses", "2027-01-02"],
    ["vendredi courses", "2027-01-01"],
    ["lundi courses", "2027-01-04"],
    ["lundi prochain courses", "2027-01-04"],
    // Dit un jeudi : le jeudi suivant
    ["jeudi courses", "2027-01-07"],
    ["dans 3 jours courses", "2027-01-03"],
    ["dans trois jours courses", "2027-01-03"],
    ["dans un jour courses", TOMORROW],
    ["dans 2 semaines courses", "2027-01-14"],
    ["le 31 décembre courses", TODAY],
    ["le 30 décembre courses", "2027-12-30"],
    ["le 1er février courses", "2027-02-01"],
    ["le 12/01 courses", "2027-01-12"],
    ["mardi 5 janvier courses", "2027-01-05"],
    ["le 12/01/2028 courses", "2028-01-12"],
    // Prochaine année où ce jour existe
    ["le 29 février courses", "2028-02-29"],
    ["un jour courses", null],
    ["courses plus tard", null],
  ])("%s", (text, date) =>
    expect(parseTasks(text, NOW, "Europe/Paris")).toEqual([
      { title: "Courses", date, timeMin: null },
    ]),
  );

  it.each([
    "Fêter le 31 février",
    "Rendre le 45/13",
    "Prendre un jour de congé",
    "Couper 1/2 baguette",
    "Yoga tous les lundis",
  ])("laisse « %s » intact", (text) =>
    expect(parse(text)).toEqual([`${text} | ${TODAY} | -`]),
  );
});

describe("héritage du jour", () => {
  it("suit la tâche précédente, y compris sans date", () => {
    expect(parse("lundi a, b, un jour c, d, demain e")).toEqual([
      "A | 2027-01-04 | -",
      "B | 2027-01-04 | -",
      "C | - | -",
      "D | - | -",
      `E | ${TOMORROW} | -`,
    ]);
  });

  it("un jour ou une heure seuls s'appliquent à la suite", () => {
    expect(parse("demain à 9h, dentiste, courses")).toEqual([
      `Dentiste | ${TOMORROW} | 09:00`,
      `Courses | ${TOMORROW} | -`,
    ]);
    expect(parse("demain : dentiste")).toEqual([`Dentiste | ${TOMORROW} | -`]);
    expect(parse("demain")).toEqual([]);
  });
});

describe("fuseau", () => {
  it("calcule aujourd'hui dans le fuseau de l'utilisateur", () => {
    const instant = new Date("2027-01-04T23:30:00Z");
    expect(parse("courses", instant, "Europe/Paris")).toEqual(["Courses | 2027-01-05 | -"]);
    expect(parse("courses", instant, "UTC")).toEqual(["Courses | 2027-01-04 | -"]);
  });

  it("compte en jours civils au changement d'heure", () => {
    const beforeDst = new Date("2027-03-27T22:30:00Z");
    expect(parse("dans 2 jours a", beforeDst)).toEqual(["A | 2027-03-29 | -"]);
  });
});

it("reste rapide sur un texte hostile", () => {
  const start = performance.now();
  parseTasks("à ".repeat(5000) + "9".repeat(5000) + " ".repeat(5000), NOW, "Europe/Paris");
  expect(performance.now() - start).toBeLessThan(500);
});
