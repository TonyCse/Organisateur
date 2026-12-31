import { addDays, civilDate, localNow, weekday, type CivilDate } from "./dates";

export type ParsedTask = {
  title: string;
  date: CivilDate | null;
  /** Minutes depuis minuit. */
  timeMin: number | null;
};

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];
const NUMBERS = ["un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];

const plain = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Accepte la lettre avec ou sans accent : fevrier, aout, apres. */
const loose = (word: string) =>
  [...word].map((c) => (plain(c) === c ? c : `[${c}${plain(c)}]`)).join("");

/** Expression entourée de limites de mots qui tiennent compte des accents. */
const word = (source: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, "iu");

const SEPARATOR = /(?<!\d),|,(?!\d)|[;\n]|(?<![\p{L}\p{N}])(?:et )?puis(?![\p{L}\p{N}-])/iu;

// ---------- Jours ----------

const PART = "(?: (?<part>matin|midi|soir|après-midi|apres-midi))?";
const PREFIX = "(?:(?:pour|avant|d'ici) )?";
const day = (source: string) => word(`${PREFIX}(?:${source})${PART}`);

const DAY = `(?<weekday>${WEEKDAYS.join("|")})`;
const MONTH = `(?<month>${MONTHS.map(loose).join("|")})`;
const YEAR = "(?<year>20\\d\\d)";

type Groups = Record<string, string | undefined>;
/** undefined : l'expression ne désigne pas une date réelle, on la laisse dans l'intitulé. */
type DayRule = [RegExp, (g: Groups, today: CivilDate) => CivilDate | null | undefined];

const count = (value = "") => {
  const index = NUMBERS.indexOf(value.toLowerCase().replace(/^une$/, "un"));
  return index >= 0 ? index + 1 : Number(value);
};

/** Date donnée, ou sa prochaine occurrence si l'année n'est pas précisée. */
function calendarDate(g: Groups, month: number, today: CivilDate) {
  const dayOfMonth = Number(g.day);
  if (g.year) return civilDate(Number(g.year), month, dayOfMonth) ?? undefined;
  const thisYear = Number(today.slice(0, 4));
  // Huit ans suffisent pour retrouver un 29 février.
  for (let year = thisYear; year <= thisYear + 8; year++) {
    const date = civilDate(year, month, dayOfMonth);
    if (date && date >= today) return date;
  }
  return undefined;
}

const DAY_RULES: DayRule[] = [
  [day("aujourd'hui"), (_, today) => today],
  [word("(?:ce|cet) (?<part>matin|midi|soir|après-midi|apres-midi)"), (_, today) => today],
  [day("demain"), (_, today) => addDays(today, 1)],
  [day("apr[èe]s[- ]demain"), (_, today) => addDays(today, 2)],
  [
    word(`dans (?<n>\\d{1,3}|une|${NUMBERS.join("|")}) (?<unit>jour|semaine)s?`),
    (g, today) => addDays(today, count(g.n) * (g.unit?.toLowerCase() === "semaine" ? 7 : 1)),
  ],
  [
    day(`(?:(?:le |ce )?${DAY} |le )(?<day>\\d{1,2})/(?<month>\\d{1,2})(?:/${YEAR})?`),
    (g, today) => calendarDate(g, Number(g.month), today),
  ],
  [
    day(`(?:le |ce )?(?:${DAY} )?(?<day>\\d{1,2})(?:er)? ${MONTH}(?: ${YEAR})?`),
    (g, today) =>
      calendarDate(g, MONTHS.findIndex((m) => plain(m) === plain(g.month ?? "")) + 1, today),
  ],
  [
    day(`(?:le |ce )?${DAY}(?: prochain)?`),
    (g, today) => {
      const target = WEEKDAYS.indexOf((g.weekday ?? "").toLowerCase());
      return addDays(today, (target - weekday(today) + 7) % 7 || 7);
    },
  ],
  [word("un jour(?! (?:de |d'|sur |par |férié))|plus tard"), () => null],
];

// ---------- Heures ----------

const clock = (n: string) =>
  `(?<h${n}>\\d{1,2})(?: ?h(?: ?(?<m${n}>[0-5]\\d))?|:(?<c${n}>[0-5]\\d))`;

/** « de 9h à 10h » : la fin reste dans l'intitulé. */
const RANGE = word(`(?:de|entre) ${clock("1")} (?:à|a|et|-) (?<end>${clock("2")})`);
const NOON = word("(?<!jusqu')(?:à|vers|dès) midi");
const TIME = new RegExp(
  `(?<![\\p{L}\\p{N}:/])(?<!jusqu')(?<!(?:pendant|durant|de|en|dans|entre|environ|jusqu'à) )` +
    `(?<prefix>(?:à|a|vers|dès|avant|pour) )?${clock("1")}(?![\\p{L}\\p{N}]|:\\d)(?! ?\\d)`,
  "giu",
);

/** Sans « à », « 1h » ou « 2h30 » se lit plutôt comme une durée. */
const SHORTEST_BARE_HOUR = 6;

const toMinutes = (g: Groups): number | null => {
  const hours = Number(g.h1);
  return hours < 24 ? hours * 60 + Number(g.m1 ?? g.c1 ?? 0) : null;
};

/** « ce soir à 8h » veut dire 20:00. */
function applyPart(minutes: number, part: string | undefined): number {
  const hour = Math.floor(minutes / 60);
  const [from, to] =
    part === "soir" ? [5, 11] : part && plain(part) === "apres-midi" ? [1, 7] : [1, 0];
  return hour >= from && hour <= to ? minutes + 12 * 60 : minutes;
}

// ---------- Extraction ----------

type Found<T> = { value: T; rest: string };

const cut = (text: string, match: RegExpExecArray, keep = "") =>
  `${text.slice(0, match.index)} ${keep} ${text.slice(match.index + match[0].length)}`;

function findDay(text: string, today: CivilDate) {
  let best: (Found<CivilDate | null> & { index: number; length: number; part?: string }) | null =
    null;
  for (const [pattern, resolve] of DAY_RULES) {
    const match = pattern.exec(text);
    if (!match) continue;
    const groups = match.groups ?? {};
    const value = resolve(groups, today);
    if (value === undefined) continue;
    const { index } = match;
    const { length } = match[0];
    // La première expression de la phrase l'emporte, la plus longue à égalité.
    if (best && (index > best.index || (index === best.index && length <= best.length))) continue;
    best = { value, rest: cut(text, match), index, length, part: groups.part };
  }
  return best;
}

function findTime(text: string): Found<number> | null {
  const range = RANGE.exec(text);
  const start = range && toMinutes(range.groups ?? {});
  // « film de 2h à 21h » : une durée puis une heure, pas une plage.
  if (range && start !== null && start >= SHORTEST_BARE_HOUR * 60) {
    return { value: start, rest: cut(text, range, `jusqu'à ${range.groups?.end}`) };
  }

  const noon = NOON.exec(text);
  if (noon) return { value: 12 * 60, rest: cut(text, noon) };

  for (const time of text.matchAll(TIME)) {
    const groups = time.groups ?? {};
    const value = toMinutes(groups);
    if (value === null) continue;
    if (!groups.prefix && !groups.c1) {
      const followedByDe = /^ ?(?:de |d')/i.test(text.slice(time.index + time[0].length));
      if (followedByDe || value < SHORTEST_BARE_HOUR * 60) continue;
    }
    return { value, rest: cut(text, time) };
  }
  return null;
}

function cleanTitle(text: string): string {
  const title = text
    .replace(/\s+/g, " ")
    .replace(/^[\s:.,-]+(?:et )?|^ ?et /i, "")
    .replace(/[\s:,-]+$/, "");
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/**
 * Découpe une phrase en tâches. Fonction pure : ni réseau, ni horloge.
 * Sans jour précisé, une tâche hérite de celui de la précédente.
 */
export function parseTasks(text: string, now: Date, timeZone: string): ParsedTask[] {
  const today = localNow(now, timeZone).date;
  const tasks: ParsedTask[] = [];
  let date: CivilDate | null = today;
  let pendingTime: number | null = null;

  const normalized = text.normalize("NFC").replace(/’/g, "'").replace(/[^\S\n]+/g, " ");
  for (const part of normalized.split(SEPARATOR)) {
    const foundDay = findDay(part, today);
    const foundTime = findTime(foundDay?.rest ?? part);
    if (foundDay) date = foundDay.value;

    const timeMin: number | null = foundTime ? applyPart(foundTime.value, foundDay?.part) : pendingTime;
    const title = cleanTitle(foundTime?.rest ?? foundDay?.rest ?? part);
    // « demain à 9h, dentiste » : le jour et l'heure valent pour la suite.
    pendingTime = title ? null : timeMin;
    if (title) tasks.push({ title, date, timeMin });
  }
  return tasks;
}
