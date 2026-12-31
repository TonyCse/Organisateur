import { z } from "zod";
import { isTimezone } from "./dates";
import { glassLimits, goalLimits } from "./water";

export const sceneSchema = z.enum(["AUTO", "DAWN", "DAY", "DUSK", "NIGHT"]);
export type SceneSetting = z.infer<typeof sceneSchema>;

export const timezoneSchema = z.string().max(64).refine(isTimezone);

export const MAX_FIRST_NAME = 40;

export const settingsPatchSchema = z
  .strictObject({
    firstName: z.string().trim().max(MAX_FIRST_NAME),
    timezone: timezoneSchema,
    scene: sceneSchema,
    waterGoalCl: z.int().min(goalLimits.min).max(goalLimits.max),
    glassCl: z.int().min(glassLimits.min).max(glassLimits.max),
  })
  .partial();
export type SettingsPatch = z.infer<typeof settingsPatchSchema>;
