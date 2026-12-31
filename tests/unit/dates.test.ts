import { describe, expect, it } from "vitest";
import { formatLongDate, greeting, isTimezone, localNow } from "@/lib/dates";

const at = (iso: string, tz = "Europe/Paris") => localNow(new Date(iso), tz);

describe("localNow", () => {
  it("change de jour à minuit dans le fuseau de l'utilisateur, pas en UTC", () => {
    expect(at("2027-01-04T22:59:59Z")).toEqual({ date: "2027-01-04", minutes: 1439 });
    expect(at("2027-01-04T23:00:00Z")).toEqual({ date: "2027-01-05", minutes: 0 });
  });

  it("donne des jours différents au même instant selon le fuseau", () => {
    expect(at("2027-01-05T10:30:00Z", "Pacific/Auckland").date).toBe("2027-01-05");
    expect(at("2027-01-05T11:30:00Z", "Pacific/Auckland").date).toBe("2027-01-06");
    expect(at("2027-01-05T03:00:00Z", "America/New_York").date).toBe("2027-01-04");
  });

  it("saute de 01:59 à 03:00 au passage à l'heure d'été", () => {
    expect(at("2027-03-28T00:59:00Z").minutes).toBe(119);
    expect(at("2027-03-28T01:00:00Z")).toEqual({ date: "2027-03-28", minutes: 180 });
  });

  it("répète 02:00 au passage à l'heure d'hiver, sans changer de jour", () => {
    expect(at("2027-10-31T00:00:00Z")).toEqual({ date: "2027-10-31", minutes: 120 });
    expect(at("2027-10-31T01:00:00Z")).toEqual({ date: "2027-10-31", minutes: 120 });
    expect(at("2027-10-31T22:59:00Z").date).toBe("2027-10-31");
    expect(at("2027-10-31T23:00:00Z").date).toBe("2027-11-01");
  });
});

it("formate un jour civil sans le décaler", () => {
  expect(formatLongDate("2027-01-05")).toBe("Mardi 5 janvier");
});

it("salue selon l'heure", () => {
  expect([299, 300, 1079, 1080].map(greeting)).toEqual([
    "Bonsoir",
    "Bonjour",
    "Bonjour",
    "Bonsoir",
  ]);
});

it("reconnaît un fuseau valide", () => {
  expect(isTimezone("Europe/Paris")).toBe(true);
  expect(isTimezone("Mars/Olympus")).toBe(false);
});
