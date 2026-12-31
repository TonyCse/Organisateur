import "server-only";
import { fromDbDate } from "@/lib/dates";
import { db } from "@/server/db";
import { requireUser } from "./session";

/** Tout ce que l'utilisateur a saisi. Jamais de jeton ni de session. */
export async function exportAccount() {
  const user = await requireUser();
  const mine = { where: { userId: user.id } };
  const alive = { where: { userId: user.id, deletedAt: null } };
  const [profile, settings, tasks, habits, water, focus] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { name: true, email: true, createdAt: true },
    }),
    db.settings.findUnique({ ...mine, omit: { userId: true } }),
    db.task.findMany({
      ...alive,
      omit: { userId: true, deletedAt: true },
      orderBy: { createdAt: "asc" },
    }),
    db.habit.findMany({
      ...alive,
      omit: { userId: true, deletedAt: true },
      include: { logs: { select: { date: true }, orderBy: { date: "asc" } } },
      orderBy: { position: "asc" },
    }),
    db.waterDay.findMany({ ...mine, omit: { userId: true }, orderBy: { date: "asc" } }),
    db.focusSession.findMany({ ...mine, omit: { userId: true }, orderBy: { startedAt: "asc" } }),
  ]);

  return {
    profile,
    settings,
    tasks: tasks.map((task) => ({ ...task, date: task.date && fromDbDate(task.date) })),
    habits: habits.map(({ logs, ...habit }) => ({
      ...habit,
      days: logs.map((log) => fromDbDate(log.date)),
    })),
    water: water.map((day) => ({ ...day, date: fromDbDate(day.date) })),
    focus,
  };
}

/** Efface le compte et, en cascade dans la base, toutes ses données et sessions. */
export async function deleteAccount(): Promise<void> {
  const user = await requireUser();
  await db.user.deleteMany({ where: { id: user.id } });
}
