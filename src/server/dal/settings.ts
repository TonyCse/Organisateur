import "server-only";
import { cache } from "react";
import { app } from "@/config/app";
import type { SettingsPatch } from "@/lib/settings-schema";
import { db } from "@/server/db";
import { requireUser } from "./session";

const select = {
  firstName: true,
  scene: true,
  timezone: true,
  waterGoalCl: true,
  glassCl: true,
} as const;

/** Réglages de l'utilisateur connecté, créés à sa première visite. */
export const getSettings = cache(async () => {
  const user = await requireUser();
  const existing = await db.settings.findUnique({
    where: { userId: user.id },
    select,
  });
  if (existing) return existing;

  return db.settings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, firstName: user.name?.split(" ")[0] ?? "" },
    update: {},
    select,
  });
});

export async function updateSettings(patch: SettingsPatch) {
  const user = await requireUser();
  await db.settings.update({ where: { userId: user.id }, data: patch });
}

/** N'écrase jamais un fuseau déjà connu. */
export async function initTimezone(timezone: string) {
  const user = await requireUser();
  await db.settings.updateMany({
    where: { userId: user.id, timezone: null },
    data: { timezone },
  });
}

export async function getTimezone(): Promise<string> {
  return (await getSettings()).timezone ?? app.defaultTimezone;
}
