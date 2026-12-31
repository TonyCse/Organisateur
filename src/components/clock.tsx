"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { localNow, type LocalNow } from "@/lib/dates";

type Clock = LocalNow & { instant: number; timezone: string };

const ClockContext = createContext<Clock | null>(null);

type Props = {
  /** Instant du rendu serveur : même valeur des deux côtés à l'hydratation. */
  initialNow: number;
  timezone: string;
  children: ReactNode;
};

/** Heure locale partagée, à la minute. S'arrête quand l'onglet est masqué. */
export function ClockProvider({ initialNow, timezone, children }: Props) {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    let timer: number | undefined;

    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    const sync = () => {
      window.clearTimeout(timer);
      document.documentElement.toggleAttribute("data-hidden", document.hidden);
      if (!document.hidden) tick();
    };

    timer = window.setTimeout(sync, 0);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const value = useMemo(
    () => ({ ...localNow(now, timezone), instant: now, timezone }),
    [now, timezone],
  );
  return <ClockContext value={value}>{children}</ClockContext>;
}

export function useClock(): Clock {
  const value = useContext(ClockContext);
  if (!value) throw new Error("useClock hors de ClockProvider");
  return value;
}

export const useLocalNow: () => LocalNow = useClock;
