import "server-only";
import type { Background } from "@/lib/background";
import { db } from "@/server/db";
import { requireUser } from "./session";

/** Adresse et voile de l'image de fond, sans ses octets. */
export async function getBackground(): Promise<Background | null> {
  const user = await requireUser();
  const row = await db.background.findFirst({
    where: { userId: user.id, deletedAt: null },
    select: { veil: true, updatedAt: true },
  });
  // La version change l'adresse : l'image peut rester en cache sans limite.
  return row && { veil: row.veil, url: `/api/fond?v=${row.updatedAt.getTime()}` };
}

export async function readBackground() {
  const user = await requireUser();
  const row = await db.background.findFirst({
    where: { userId: user.id, deletedAt: null },
    select: { data: true },
  });
  return row?.data ?? null;
}

export async function saveBackground(data: Uint8Array<ArrayBuffer>, veil: number): Promise<void> {
  const user = await requireUser();
  const values = { data, veil, updatedAt: new Date(), deletedAt: null };
  await db.background.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...values },
    update: values,
  });
}

/** Retrait annulable : l'image reste masquée jusqu'à `purgeBackground`. */
export async function hideBackground(hidden: boolean): Promise<boolean> {
  const user = await requireUser();
  const { count } = await db.background.updateMany({
    where: { userId: user.id },
    data: { deletedAt: hidden ? new Date() : null },
  });
  return count === 1;
}

export async function purgeBackground(): Promise<void> {
  const user = await requireUser();
  await db.background.deleteMany({ where: { userId: user.id, deletedAt: { not: null } } });
}
