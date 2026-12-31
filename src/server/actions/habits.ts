"use server";

import {
  habitCheckSchema,
  habitOrderSchema,
  habitPatchSchema,
  newHabitSchema,
} from "@/lib/habits";
import * as habits from "@/server/dal/habits";
import { runAction } from "./run";

export async function createHabit(input: unknown) {
  return runAction(newHabitSchema, input, habits.createHabit);
}

export async function updateHabit(input: unknown) {
  return runAction(habitPatchSchema, input, habits.updateHabit);
}

export async function reorderHabits(input: unknown) {
  return runAction(habitOrderSchema, input, habits.reorderHabits);
}

export async function checkHabit(input: unknown) {
  return runAction(habitCheckSchema, input, habits.checkHabit);
}
