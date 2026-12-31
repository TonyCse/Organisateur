import { expect, it } from "vitest";
import { formatDay, formatTime } from "@/lib/dates";
import { newTasksSchema, splitToday, taskPatchSchema, type Task } from "@/lib/tasks";

const make = (title: string, extra: Partial<Task> = {}): Task => ({
  id: title, title, date: "2027-01-05", timeMin: null, doneOn: null, position: 0, ...extra,
});

it("découpe la liste autour de maintenant", () => {
  const { late, next, done } = splitToday(
    [
      make("sans heure"),
      make("soir", { timeMin: 1200 }),
      make("matin", { timeMin: 480 }),
      make("maintenant", { timeMin: 600 }),
      make("hier", { date: "2027-01-04", timeMin: 1300 }),
      make("faite", { timeMin: 500, doneOn: "2027-01-05" }),
      make("demain", { date: "2027-01-06" }),
      make("sans date", { date: null }),
    ],
    { date: "2027-01-05", minutes: 600 },
  );
  expect(late.map((t) => t.title)).toEqual(["hier", "matin"]);
  expect(next.map((t) => t.title)).toEqual(["maintenant", "soir", "sans heure"]);
  expect(done.map((t) => t.title)).toEqual(["faite"]);
});

it("refuse les entrées invalides", () => {
  const id = "3f0e1c52-6f0e-4a53-9d0c-0b7f6f1f0a11";
  const ok = { id, title: "a", date: null, timeMin: null };
  expect(newTasksSchema.safeParse([ok]).success).toBe(true);
  for (const bad of [
    { ...ok, title: "  " }, { ...ok, id: "1" }, { ...ok, timeMin: 1440 },
    { ...ok, date: "2027-02-30" }, { ...ok, userId: "alice" },
  ]) {
    expect(newTasksSchema.safeParse([bad]).success).toBe(false);
  }
  expect(taskPatchSchema.safeParse({ id, userId: "alice" }).success).toBe(false);
});

it("affiche jours et heures", () => {
  const day = (date: string | null) => formatDay(date, "2026-12-31");
  expect([day("2026-12-31"), day("2027-01-01"), day("2026-12-30"), day(null)]).toEqual([
    "aujourd'hui", "demain", "hier", "sans date",
  ]);
  expect(day("2027-01-04")).toBe("lun. 4 janv.");
  expect(day("2027-12-30")).toBe("jeu. 30 déc. 2027");
  expect(formatTime(545)).toBe("09:05");
});
