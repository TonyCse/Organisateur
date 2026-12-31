import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { TodayTasks } from "@/features/tasks/today-tasks";
import { getSettings } from "@/server/dal/settings";
import { listTodayTasks } from "@/server/dal/tasks";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default async function TodayPage() {
  const [{ firstName }, tasks] = await Promise.all([getSettings(), listTodayTasks()]);
  return (
    <div className="grid min-h-(--page-height) grid-rows-[auto_auto_1fr] gap-6">
      <div className="mb-2">
        <Greeting firstName={firstName} />
      </div>
      <TodayTasks tasks={tasks} />
    </div>
  );
}
