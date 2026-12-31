"use server";

import { refresh } from "next/cache";
import { settingsPatchSchema, timezoneSchema } from "@/lib/settings-schema";
import { initTimezone, updateSettings } from "@/server/dal/settings";
import { requireUser } from "@/server/dal/session";
import type { ActionResult } from "./result";

export async function saveSettings(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = settingsPatchSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Réglage invalide." };

  try {
    await updateSettings(parsed.data);
  } catch (error) {
    console.error("saveSettings", error);
    return { ok: false, error: "Réglage non enregistré. Réessaie." };
  }
  refresh();
  return { ok: true };
}

export async function saveDetectedTimezone(input: unknown): Promise<void> {
  await requireUser();
  const parsed = timezoneSchema.safeParse(input);
  if (!parsed.success) return;
  await initTimezone(parsed.data);
  refresh();
}
