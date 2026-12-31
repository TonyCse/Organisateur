"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { localNow, type LocalNow } from "@/lib/dates";

const ClockContext = createContext<LocalNow | null>(null);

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

  return <ClockContext value={localNow(now, timezone)}>{children}</ClockContext>;
}

export function useLocalNow(): LocalNow {
  const value = useContext(ClockContext);
  if (!value) throw new Error("useLocalNow hors de ClockProvider");
  return value;
}
