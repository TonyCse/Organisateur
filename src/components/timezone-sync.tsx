"use client";

import { useEffect } from "react";
import { saveDetectedTimezone } from "@/server/actions/settings";

/** Première visite seulement : transmet le fuseau du navigateur. */
export function TimezoneSync() {
  useEffect(() => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    // En cas d'échec, le fuseau par défaut reste utilisé et la prochaine visite réessaie.
    saveDetectedTimezone(timeZone).catch(() => {});
  }, []);
  return null;
}
