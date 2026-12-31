import { z } from "zod";
import type { CivilDate } from "./dates";

export type Task = {
  id: string;
  title: string;
  date: CivilDate | null;
  timeMin: number | null;
  /** Jour civil où la tâche a été faite, null si elle est à faire. */
  doneOn: CivilDate | null;
  position: number;
};

export const MAX_TITLE = 200;
/** Longueur maximale de la saisie et nombre de tâches qu'elle peut créer. */
export const MAX_SENTENCE = 2000;
export const MAX_TASKS_AT_ONCE = 50;

const id = z.uuid();
const title = z.string().trim().min(1).max(MAX_TITLE);
const date = z.iso.date().nullable();
const timeMin = z.int().min(0).max(1439).nullable();

export const newTasksSchema = z
  .array(z.strictObject({ id, title, date, timeMin }))
  .min(1)
  .max(MAX_TASKS_AT_ONCE);
export type NewTask = z.infer<typeof newTasksSchema>[number];

export const taskPatchSchema = z.strictObject({
  id,
  title: title.optional(),
  date: date.optional(),
  timeMin: timeMin.optional(),
  done: z.boolean().optional(),
});
export type TaskPatch = z.infer<typeof taskPatchSchema>;

export const taskIdSchema = id;

type Now = { date: CivilDate; minutes: number };

/** Une tâche passée reste visible tant qu'elle n'est pas faite, ou si elle l'a été aujourd'hui. */
export function belongsToToday(task: Task, today: CivilDate): boolean {
  if (task.date === null || task.date > today) return false;
  return task.date === today || task.doneOn === null || task.doneOn === today;
}

export function isLate(task: Task, now: Now): boolean {
  if (task.doneOn !== null || task.date === null) return false;
  if (task.date !== now.date) return task.date < now.date;
  return task.timeMin !== null && task.timeMin < now.minutes;
}

/** Par jour, puis par heure, les tâches sans heure en dernier. */
export function compareTasks(a: Task, b: Task): number {
  return (
    (a.date ?? "9999").localeCompare(b.date ?? "9999") ||
    (a.timeMin ?? 1440) - (b.timeMin ?? 1440) ||
    a.position - b.position ||
    a.id.localeCompare(b.id)
  );
}

/** Liste du jour, découpée autour de la ligne « Maintenant ». */
export function splitToday(tasks: readonly Task[], now: Now) {
  const visible = tasks.filter((task) => belongsToToday(task, now.date)).sort(compareTasks);
  const open = visible.filter((task) => task.doneOn === null);
  return {
    late: open.filter((task) => isLate(task, now)),
    next: open.filter((task) => !isLate(task, now)),
    done: visible.filter((task) => task.doneOn !== null),
  };
}
