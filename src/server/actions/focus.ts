"use server";

import { focusIdSchema, startFocusSchema } from "@/lib/focus";
import * as focus from "@/server/dal/focus";
import { runAction } from "./run";

export async function startFocus(input: unknown) {
  return runAction(startFocusSchema, input, focus.startFocus);
}

export async function pauseFocus(input: unknown) {
  return runAction(focusIdSchema, input, focus.pauseFocus);
}

export async function resumeFocus(input: unknown) {
  return runAction(focusIdSchema, input, focus.resumeFocus);
}

export async function stopFocus(input: unknown) {
  return runAction(focusIdSchema, input, focus.stopFocus);
}

export async function finishFocus(input: unknown) {
  return runAction(focusIdSchema, input, focus.finishFocus);
}
