"use server";

import { z } from "zod";
import { hideBackground, purgeBackground } from "@/server/dal/background";
import { runAction } from "./run";

export async function setBackgroundHidden(input: unknown) {
  return runAction(z.boolean(), input, hideBackground);
}

export async function forgetBackground() {
  return runAction(z.undefined(), undefined, purgeBackground);
}
