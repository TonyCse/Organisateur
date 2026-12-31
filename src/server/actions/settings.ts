"use server";

import { settingsPatchSchema, timezoneSchema } from "@/lib/settings-schema";
import { initTimezone, updateSettings } from "@/server/dal/settings";
import { runAction } from "./run";

export async function saveSettings(input: unknown) {
  return runAction(settingsPatchSchema, input, updateSettings);
}

export async function saveDetectedTimezone(input: unknown) {
  return runAction(timezoneSchema, input, initTimezone);
}
