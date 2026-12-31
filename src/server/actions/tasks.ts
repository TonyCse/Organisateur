"use server";

import { newTasksSchema, taskIdSchema, taskPatchSchema } from "@/lib/tasks";
import * as tasks from "@/server/dal/tasks";
import { runAction } from "./run";

export async function createTasks(input: unknown) {
  return runAction(newTasksSchema, input, tasks.createTasks);
}

export async function updateTask(input: unknown) {
  return runAction(taskPatchSchema, input, tasks.updateTask);
}

export async function deleteTask(input: unknown) {
  return runAction(taskIdSchema, input, tasks.deleteTask);
}

export async function restoreTask(input: unknown) {
  return runAction(taskIdSchema, input, tasks.restoreTask);
}
