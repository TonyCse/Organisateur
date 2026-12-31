import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { getSettings } from "@/server/dal/settings";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default async function TodayPage() {
  const { firstName } = await getSettings();
  return <Greeting firstName={firstName} />;
}
