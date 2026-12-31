"use client";

import { useEffect, useState } from "react";
import { useClock } from "@/components/clock";
import { remainingMs, type FocusState } from "@/lib/focus";

/** Temps restant, rafraîchi à chaque seconde pleine et suspendu si l'onglet est masqué. */
export function useRemaining(session: FocusState): number {
  const { instant } = useClock();
  const [now, setNow] = useState(instant);

  useEffect(() => {
    let timer: number | undefined;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (session.status !== "RUNNING" || document.hidden) return;
      timer = window.setTimeout(tick, (remainingMs(session, time) % 1000) + 10);
    };
    const onVisibility = () => {
      window.clearTimeout(timer);
      if (!document.hidden) tick();
    };
    timer = window.setTimeout(tick, 0);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session]);

  return remainingMs(session, now);
}
