import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { requireUser } from "@/server/dal/session";

export const metadata: Metadata = { title: "Semaine" };

export default async function WeekPage() {
  await requireUser();
  return <PageTitle>Semaine</PageTitle>;
}
