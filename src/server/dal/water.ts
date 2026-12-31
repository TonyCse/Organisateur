import "server-only";
import { localNow, toDbDate } from "@/lib/dates";
import { MAX_DAY_CL, type Glasses } from "@/lib/water";
import { db } from "@/server/db";
import { requireUser } from "./session";
import { getSettings, getTimezone } from "./settings";

const today = async () => localNow(Date.now(), await getTimezone()).date;

export async function getTodayWater(): Promise<number> {
  const user = await requireUser();
  const day = await db.waterDay.findUnique({
    where: { userId_date: { userId: user.id, date: toDbDate(await today()) } },
    select: { amountCl: true },
  });
  return day?.amountCl ?? 0;
}

/**
 * Une seule instruction SQL : la base fait l'addition elle-même. Des clics
 * rapides ou deux appareils ne peuvent donc pas s'écraser.
 */
export async function addWater(glasses: Glasses): Promise<void> {
  const user = await requireUser();
  const { glassCl } = await getSettings();
  const date = await today();
  const delta = glasses * glassCl;

  await db.$executeRaw`
    INSERT INTO "WaterDay" ("userId", "date", "amountCl")
    VALUES (${user.id}, ${date}::date, GREATEST(0, ${delta}::int))
    ON CONFLICT ("userId", "date") DO UPDATE
    SET "amountCl" = LEAST(${MAX_DAY_CL}::int, GREATEST(0, "WaterDay"."amountCl" + ${delta}::int))`;
}
