"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useLocalNow } from "@/components/clock";

/** Recharge les données au retour sur l'onglet et au changement de jour. */
export function KeepFresh() {
  const router = useRouter();
  const { date } = useLocalNow();
  const shown = useRef(date);

  useEffect(() => {
    if (shown.current === date) return;
    shown.current = date;
    router.refresh();
  }, [date, router]);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  return null;
}
