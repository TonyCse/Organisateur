import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { AllTasks } from "@/features/tasks/all-tasks";
import { listAllTasks } from "@/server/dal/tasks";

export const metadata: Metadata = { title: "Toutes les tâches" };

export default async function TasksPage() {
  return (
    <div className="grid max-w-3xl gap-6">
      <PageTitle>Toutes les tâches</PageTitle>
      <AllTasks tasks={await listAllTasks()} />
    </div>
  );
}
