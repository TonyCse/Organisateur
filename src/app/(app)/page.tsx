import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { FocusWidget } from "@/features/focus/focus-widget";
import { HabitsWidget } from "@/features/habits/habits-widget";
import { EXAMPLE } from "@/features/tasks/example";
import { TodayTasks } from "@/features/tasks/today-tasks";
import { listHabits } from "@/server/dal/habits";
import { getSettings } from "@/server/dal/settings";
import { WaterWidget } from "@/features/water/water-widget";
import { listTodayTasks } from "@/server/dal/tasks";
import { getTodayWater } from "@/server/dal/water";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default async function TodayPage({ searchParams }: PageProps<"/">) {
  const [{ essai }, settings, tasks, amountCl, habits] = await Promise.all([
    searchParams,
    getSettings(),
    listTodayTasks(),
    getTodayWater(),
    listHabits(),
  ]);
  return (
    <div className="grid min-h-(--page-height) grid-rows-[auto_auto_1fr] gap-6">
      <div className="mb-2">
        <Greeting firstName={settings.firstName} />
      </div>
      <TodayTasks tasks={tasks} initialText={essai ? EXAMPLE : undefined}>
        <WaterWidget
          amountCl={amountCl}
          goalCl={settings.waterGoalCl}
          glassCl={settings.glassCl}
        />
        {/* Empilés sur écran moyen, chacun sa colonne sur grand écran. */}
        <div className="contents xl:grid xl:gap-4 2xl:contents">
          <HabitsWidget habits={habits} />
          <FocusWidget tasks={tasks} />
        </div>
      </TodayTasks>
    </div>
  );
}
