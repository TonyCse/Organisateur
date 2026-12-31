"use server";

import { glassesSchema } from "@/lib/water";
import * as water from "@/server/dal/water";
import { runAction } from "./run";

export async function addWater(input: unknown) {
  return runAction(glassesSchema, input, water.addWater);
}
