import { z } from "zod";
import { addDays, type CivilDate } from "./dates";

export type Habit = {
  id: string;
  title: string;
  position: number;
  archived: boolean;
  /** Jours cochés parmi les sept derniers. */
  days: CivilDate[];
};

export const MAX_HABIT_TITLE = 60;
export const MAX_HABITS = 30;

const id = z.uuid();
const title = z.string().trim().min(1).max(MAX_HABIT_TITLE);

export const newHabitSchema = z.strictObject({ id, title });
export type NewHabit = z.infer<typeof newHabitSchema>;

export const habitPatchSchema = z.strictObject({
  id,
  title: title.optional(),
  archived: z.boolean().optional(),
});
export type HabitPatch = z.infer<typeof habitPatchSchema>;

export const habitCheckSchema = z.strictObject({ id, done: z.boolean() });
export type HabitCheck = z.infer<typeof habitCheckSchema>;

export const habitOrderSchema = z.array(id).min(1).max(MAX_HABITS);

/** Les sept derniers jours, aujourd'hui en dernier. */
export function lastSevenDays(today: CivilDate): CivilDate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
}
