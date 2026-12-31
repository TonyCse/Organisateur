import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { requireUser } from "@/server/dal/session";

export const metadata: Metadata = { title: "Toutes les tâches" };

export default async function TasksPage() {
  await requireUser();
  return <PageTitle>Toutes les tâches</PageTitle>;
}
