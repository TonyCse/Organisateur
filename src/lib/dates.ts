/** Jour civil au format AAAA-MM-JJ. Jamais converti en instant UTC. */
export type CivilDate = string;

export type LocalNow = {
  date: CivilDate;
  /** Minutes depuis minuit, heure murale. */
  minutes: number;
};

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Jour civil et heure murale d'un instant dans un fuseau donné. */
export function localNow(instant: Date | number, timeZone: string): LocalNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** « jeu. » et « 31 » */
export function formatDayParts(date: CivilDate): { name: string; number: number } {
  const name = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short" });
  return { name: name.format(toDbDate(date)), number: Number(date.slice(8)) };
}

/** « Jeudi 31 décembre » */
export function formatLongDate(date: CivilDate): string {
  const text = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function greeting(minutes: number): "Bonjour" | "Bonsoir" {
  return minutes >= 5 * 60 && minutes < 18 * 60 ? "Bonjour" : "Bonsoir";
}

/** Vrai si l'année, le mois (1 à 12) et le jour forment une date réelle. */
export function civilDate(year: number, month: number, day: number): CivilDate | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  const exists = d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  return exists ? fromDbDate(d) : null;
}

export function addDays(date: CivilDate, days: number): CivilDate {
  const d = toDbDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromDbDate(d);
}

/** 0 = dimanche */
export function weekday(date: CivilDate): number {
  return toDbDate(date).getUTCDay();
}

/** Lundi de la semaine qui contient ce jour. */
export function weekStart(date: CivilDate): CivilDate {
  return addDays(date, -((weekday(date) + 6) % 7));
}

export function weekDays(start: CivilDate): CivilDate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** « 28 décembre – 3 janvier », ou « 5 – 11 janvier » dans un même mois */
export function formatWeek(start: CivilDate): string {
  const end = addDays(start, 6);
  const month = (date: CivilDate) =>
    new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long" }).format(toDbDate(date));
  const from = start.slice(0, 7) === end.slice(0, 7) ? "" : ` ${month(start)}`;
  return `${Number(start.slice(8))}${from} – ${Number(end.slice(8))} ${month(end)}`;
}

/** Colonnes @db.Date : Prisma les représente par minuit UTC. */
export function toDbDate(date: CivilDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function fromDbDate(date: Date): CivilDate {
  return date.toISOString().slice(0, 10);
}

/** « aujourd'hui », « demain », « lun. 4 janv. » ou « sans date » */
export function formatDay(date: CivilDate | null, today: CivilDate): string {
  if (date === null) return "sans date";
  if (date === today) return "aujourd'hui";
  if (date === addDays(today, 1)) return "demain";
  if (date === addDays(today, -1)) return "hier";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.slice(0, 4) !== today.slice(0, 4) && Math.abs(daysBetween(today, date)) > 300
      ? { year: "numeric" }
      : {}),
  }).format(toDbDate(date));
}

function daysBetween(from: CivilDate, to: CivilDate): number {
  return (toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000;
}

/** 1110 → « 18:30 » */
export function formatTime(minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}
