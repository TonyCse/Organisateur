import "server-only";
import { pause, resume, type FocusState, type StartFocus } from "@/lib/focus";
import { db } from "@/server/db";
import { requireUser } from "./session";

const ACTIVE = { in: ["RUNNING", "PAUSED"] as ("RUNNING" | "PAUSED")[] };
/** Le navigateur peut avoir une horloge légèrement en avance. */
const CLOCK_SLACK_MS = 5000;

/** Clôt une session arrivée à son terme pendant que l'application était fermée. */
const completeExpired = (userId: string) =>
  db.focusSession.updateMany({
    where: { userId, status: "RUNNING", endsAt: { lte: new Date() } },
    data: { status: "COMPLETED" },
  });

async function findActive(userId: string): Promise<FocusState | null> {
  const row = await db.focusSession.findFirst({
    where: { userId, status: ACTIVE },
    select: {
      id: true,
      durationMin: true,
      status: true,
      endsAt: true,
      remainingSec: true,
      task: { select: { title: true } },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    durationMin: row.durationMin,
    status: row.status === "PAUSED" ? "PAUSED" : "RUNNING",
    endsAt: row.endsAt?.getTime() ?? null,
    remainingSec: row.remainingSec,
    taskTitle: row.task?.title ?? null,
  };
}

export async function getActiveFocus(): Promise<FocusState | null> {
  const user = await requireUser();
  await completeExpired(user.id);
  return findActive(user.id);
}

export async function startFocus({ id, durationMin, taskId }: StartFocus): Promise<void> {
  const user = await requireUser();
  const task = taskId
    ? await db.task.findFirst({
        where: { id: taskId, userId: user.id, deletedAt: null },
        select: { id: true },
      })
    : null;
  await completeExpired(user.id);
  const now = Date.now();
  await db.$transaction([
    // Une session oubliée sur un autre appareil laisse la place à la nouvelle.
    db.focusSession.updateMany({
      where: { userId: user.id, status: ACTIVE },
      data: { status: "STOPPED" },
    }),
    db.focusSession.create({
      data: {
        id,
        userId: user.id,
        taskId: task?.id ?? null,
        durationMin,
        startedAt: new Date(now),
        endsAt: new Date(now + durationMin * 60_000),
        status: "RUNNING",
      },
    }),
  ]);
}

async function change(
  id: string,
  from: "RUNNING" | "PAUSED",
  next: (state: FocusState, now: number) => FocusState,
): Promise<boolean> {
  const user = await requireUser();
  const current = await findActive(user.id);
  if (current?.id !== id || current.status !== from) return false;
  const { status, endsAt, remainingSec } = next(current, Date.now());
  const { count } = await db.focusSession.updateMany({
    where: { id, userId: user.id, status: from },
    data: { status, remainingSec, endsAt: endsAt === null ? null : new Date(endsAt) },
  });
  return count === 1;
}

export const pauseFocus = (id: string) => change(id, "RUNNING", pause);
export const resumeFocus = (id: string) => change(id, "PAUSED", resume);

/** Arrêt volontaire. Sans effet si la session est déjà close. */
export async function stopFocus(id: string): Promise<void> {
  const user = await requireUser();
  await db.focusSession.updateMany({
    where: { id, userId: user.id, status: ACTIVE },
    data: { status: "STOPPED" },
  });
}

/** Fin naturelle : refusée si l'heure n'est pas venue. */
export async function finishFocus(id: string): Promise<void> {
  const user = await requireUser();
  await db.focusSession.updateMany({
    where: {
      id,
      userId: user.id,
      status: "RUNNING",
      endsAt: { lte: new Date(Date.now() + CLOCK_SLACK_MS) },
    },
    data: { status: "COMPLETED" },
  });
}
