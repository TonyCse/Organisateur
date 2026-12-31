import { describe, expect, it } from "vitest";
import { formatWeek, weekDays, weekStart } from "@/lib/dates";
import { groupTasks, matchesSearch, type Task } from "@/lib/tasks";

describe("semaine", () => {
  it("commence le lundi, même le dimanche et à cheval sur deux années", () => {
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(weekStart("2027-01-04")).toBe("2027-01-04");
    expect(weekDays("2026-12-28").at(-1)).toBe("2027-01-03");
  });

  it("se nomme sans répéter le mois", () => {
    expect(formatWeek("2027-01-04")).toBe("4 – 10 janvier");
    expect(formatWeek("2026-12-28")).toBe("28 décembre – 3 janvier");
  });
});

describe("recherche", () => {
  it("ignore accents, casse et ordre des mots", () => {
    expect(matchesSearch("Appeler le vétérinaire", "VETE app")).toBe(true);
    expect(matchesSearch("Appeler le vétérinaire", "dentiste")).toBe(false);
    expect(matchesSearch("Appeler le vétérinaire", "")).toBe(true);
  });
});

describe("groupes", () => {
  const task = (title: string, patch: Partial<Task>): Task => ({
    id: title,
    title,
    date: null,
    timeMin: null,
    doneOn: null,
    position: 1,
    ...patch,
  });

  it("range chaque tâche dans un seul groupe", () => {
    const groups = groupTasks(
      [
        task("hier", { date: "2027-01-04" }),
        task("matin passé", { date: "2027-01-05", timeMin: 480 }),
        task("ce soir", { date: "2027-01-05", timeMin: 1200 }),
        task("un jour", {}),
        task("faite avant", { date: "2027-01-01", doneOn: "2027-01-01" }),
        task("faite après", { doneOn: "2027-01-03" }),
      ],
      { date: "2027-01-05", minutes: 600 },
    );
    const titles = Object.values(groups).map((list) => list.map((item) => item.title));
    expect(titles).toEqual([
      ["hier", "matin passé"],
      ["ce soir"],
      ["un jour"],
      ["faite après", "faite avant"],
    ]);
  });
});
