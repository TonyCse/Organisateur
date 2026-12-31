"use client";

import { usePathname } from "next/navigation";
import { formatCountdown, type FocusState } from "@/lib/focus";
import { useFocus } from "./focus-provider";
import { useRemaining } from "./use-remaining";

/** Rappel discret du minuteur sur les autres écrans. */
export function FocusPill() {
  const { session } = useFocus();
  // L'accueil montre déjà le widget.
  if (usePathname() === "/" || !session) return null;
  return <Pill session={session} />;
}

function Pill({ session }: { session: FocusState }) {
  const { expand } = useFocus();
  const remaining = useRemaining(session);
  return (
    <button
      type="button"
      onClick={expand}
      aria-label="Agrandir le focus"
      className="pressable fixed top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 h-11 rounded-full border border-now bg-night px-4 font-medium text-now tabular-nums"
    >
      {formatCountdown(remaining)}
    </button>
  );
}
