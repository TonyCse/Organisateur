"use client";

import { useTransition } from "react";
import { useToast } from "@/components/toast";
import { save } from "@/lib/save";
import type { ActionResult } from "@/server/actions/result";

/**
 * Affiche le changement aussitôt, l'enregistre ensuite. En cas d'échec, React
 * revient de lui-même à la dernière version du serveur et un message s'affiche.
 */
export function useSave() {
  const [, startTransition] = useTransition();
  const toast = useToast();

  return (optimistic: () => void, request: () => Promise<ActionResult>, onFail?: () => void) =>
    startTransition(async () => {
      optimistic();
      const result = await save(request());
      if (result.ok) return;
      toast({ message: result.error, tone: "error" });
      onFail?.();
    });
}
