import "server-only";
import { addDays, fromDbDate, localNow, toDbDate, type CivilDate } from "@/lib/dates";
import { belongsToToday, type NewTask, type Task, type TaskPatch } from "@/lib/tasks";
import { db } from "@/server/db";
import { requireUser } from "./session";
import { getTimezone } from "./settings";

const DAY_MS = 86_400_000;

const select = {
  id: true,
  title: true,
  date: true,
  timeMin: true,
  doneAt: true,
  position: true,
} as const;

type Row = Omit<Task, "date" | "doneOn"> & { date: Date | null; doneAt: Date | null };

const toTask = ({ doneAt, date, ...row }: Row, timezone: string): Task => ({
  ...row,
  date: date && fromDbDate(date),
  doneOn: doneAt && localNow(doneAt, timezone).date,
});

/** Tâches du jour, plus celles en retard. */
export async function listTodayTasks(): Promise<Task[]> {
  const user = await requireUser();
  const timezone = await getTimezone();
  const now = Date.now();
  const today = localNow(now, timezone).date;

  const rows = await db.task.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      OR: [
        { date: toDbDate(today) },
        { date: { lt: toDbDate(today) }, doneAt: null },
        // Large exprès : le tri exact se fait en jours civils juste après.
        { date: { lt: toDbDate(today) }, doneAt: { gte: new Date(now - 2 * DAY_MS) } },
      ],
    },
    select,
  });

  return rows.map((row) => toTask(row, timezone)).filter((task) => belongsToToday(task, today));
}

/** Tâches des sept jours à partir de `start`. */
export async function listWeekTasks(start: CivilDate): Promise<Task[]> {
  const user = await requireUser();
  const timezone = await getTimezone();
  const rows = await db.task.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      date: { gte: toDbDate(start), lt: toDbDate(addDays(start, 7)) },
    },
    select,
  });
  return rows.map((row) => toTask(row, timezone));
}

export async function listAllTasks(): Promise<Task[]> {
  const user = await requireUser();
  const timezone = await getTimezone();
  const rows = await db.task.findMany({ where: { userId: user.id, deletedAt: null }, select });
  return rows.map((row) => toTask(row, timezone));
}

export async function createTasks(tasks: NewTask[]): Promise<void> {
  const user = await requireUser();
  const last = await db.task.aggregate({
    where: { userId: user.id },
    _max: { position: true },
  });
  const start = (last._max.position ?? 0) + 1;

  await db.task.createMany({
    data: tasks.map(({ id, title, date, timeMin }, index) => ({
      id,
      userId: user.id,
      title,
      date: date && toDbDate(date),
      timeMin,
      position: start + index,
    })),
    // Un renvoi de la même requête ne crée pas de doublon.
    skipDuplicates: true,
  });
}

/** Faux si la tâche n'existe pas ou n'appartient pas à l'utilisateur. */
export async function updateTask({ id, done, date, ...patch }: TaskPatch): Promise<boolean> {
  const user = await requireUser();
  const { count } = await db.task.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: {
      ...patch,
      ...(date !== undefined && { date: date && toDbDate(date) }),
      ...(done !== undefined && { doneAt: done ? new Date() : null }),
    },
  });
  return count === 1;
}

/** Suppression annulable. Purge au passage ce qui a été supprimé depuis plus d'un jour. */
export async function deleteTask(id: string): Promise<boolean> {
  const user = await requireUser();
  await db.task.deleteMany({
    where: { userId: user.id, deletedAt: { lt: new Date(Date.now() - DAY_MS) } },
  });
  const { count } = await db.task.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  return count === 1;
}

export async function restoreTask(id: string): Promise<boolean> {
  const user = await requireUser();
  const { count } = await db.task.updateMany({
    where: { id, userId: user.id },
    data: { deletedAt: null },
  });
  return count === 1;
}
