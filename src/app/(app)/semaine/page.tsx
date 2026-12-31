import type { Metadata } from "next";
import { z } from "zod";
import { WeekBoard } from "@/features/week/week-board";
import { WeekHeader } from "@/features/week/week-header";
import { localNow, weekStart } from "@/lib/dates";
import { getTimezone } from "@/server/dal/settings";
import { listWeekTasks } from "@/server/dal/tasks";

export const metadata: Metadata = { title: "Semaine" };

// Bornes larges : au-delà, le calcul des dates n'a plus de sens.
const startSchema = z.iso.date().refine((date) => date >= "1970-01-05" && date < "9999-01-01");

export default async function WeekPage({ searchParams }: PageProps<"/semaine">) {
  const [{ debut }, timezone] = await Promise.all([searchParams, getTimezone()]);
  const asked = startSchema.safeParse(debut);
  // Rendu à la requête : l'heure du serveur est l'instant voulu.
  // eslint-disable-next-line react-hooks/purity
  const current = weekStart(localNow(Date.now(), timezone).date);
  const start = asked.success ? weekStart(asked.data) : current;

  return (
    <div className="grid min-h-(--page-height) grid-rows-[auto_1fr] gap-6">
      <WeekHeader start={start} current={current} />
      {/* Une clé par semaine : le défilement repart du bon jour. */}
      <WeekBoard key={start} start={start} tasks={await listWeekTasks(start)} />
    </div>
  );
}
