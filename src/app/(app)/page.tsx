import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { TodayTasks } from "@/features/tasks/today-tasks";
import { getSettings } from "@/server/dal/settings";
import { WaterWidget } from "@/features/water/water-widget";
import { listTodayTasks } from "@/server/dal/tasks";
import { getTodayWater } from "@/server/dal/water";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default async function TodayPage() {
  const [settings, tasks, amountCl] = await Promise.all([
    getSettings(),
    listTodayTasks(),
    getTodayWater(),
  ]);
  return (
    <div className="grid min-h-(--page-height) grid-rows-[auto_auto_1fr] gap-6">
      <div className="mb-2">
        <Greeting firstName={settings.firstName} />
      </div>
      <TodayTasks tasks={tasks}>
        <WaterWidget
          amountCl={amountCl}
          goalCl={settings.waterGoalCl}
          glassCl={settings.glassCl}
        />
      </TodayTasks>
    </div>
  );
}
