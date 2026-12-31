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
