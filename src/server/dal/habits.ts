import "server-only";
import { addDays, fromDbDate, localNow, toDbDate } from "@/lib/dates";
import { MAX_HABITS, type Habit, type HabitCheck, type HabitPatch, type NewHabit } from "@/lib/habits";
import { db } from "@/server/db";
import { requireUser } from "./session";
import { getTimezone } from "./settings";

const today = async () => localNow(Date.now(), await getTimezone()).date;

export async function listHabits(): Promise<Habit[]> {
  const user = await requireUser();
  const from = addDays(await today(), -6);
  const rows = await db.habit.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      position: true,
      archivedAt: true,
      logs: { where: { userId: user.id, date: { gte: toDbDate(from) } }, select: { date: true } },
    },
  });
  return rows.map(({ logs, archivedAt, ...habit }) => ({
    ...habit,
    archived: archivedAt !== null,
    days: logs.map((log) => fromDbDate(log.date)),
  }));
}

/** Faux si la limite est atteinte. */
export async function createHabit({ id, title }: NewHabit): Promise<boolean> {
  const user = await requireUser();
  const { _max, _count } = await db.habit.aggregate({
    where: { userId: user.id, deletedAt: null },
    _max: { position: true },
    _count: true,
  });
  if (_count >= MAX_HABITS) return false;
  await db.habit.createMany({
    data: [{ id, userId: user.id, title, position: (_max.position ?? 0) + 1 }],
    skipDuplicates: true,
  });
  return true;
}

export async function updateHabit({ id, title, archived }: HabitPatch): Promise<boolean> {
  const user = await requireUser();
  const { count } = await db.habit.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: {
      ...(title !== undefined && { title }),
      ...(archived !== undefined && { archivedAt: archived ? new Date() : null }),
    },
  });
  return count === 1;
}

export async function reorderHabits(ids: string[]): Promise<void> {
  const user = await requireUser();
  await db.$transaction(
    ids.map((id, index) =>
      db.habit.updateMany({ where: { id, userId: user.id }, data: { position: index + 1 } }),
    ),
  );
}

/** Coche ou décoche aujourd'hui. Les jours passés ne se modifient pas. */
export async function checkHabit({ id, done }: HabitCheck): Promise<boolean> {
  const user = await requireUser();
  const date = toDbDate(await today());
  const owned = await db.habit.count({ where: { id, userId: user.id, deletedAt: null } });
  if (!owned) return false;

  if (done) {
    await db.habitLog.createMany({
      data: [{ habitId: id, userId: user.id, date }],
      skipDuplicates: true,
    });
  } else {
    await db.habitLog.deleteMany({ where: { habitId: id, userId: user.id, date } });
  }
  return true;
}
