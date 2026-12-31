"use client";

import type { ReactNode } from "react";
import { FocusOverlay } from "@/features/focus/focus-overlay";
import { FocusPill } from "@/features/focus/focus-pill";
import { useFocus } from "@/features/focus/focus-provider";

/** Pendant un focus en plein écran, l'interface s'efface et devient inerte. */
export function AppShell({ children }: { children: ReactNode }) {
  const { immersive } = useFocus();
  return (
    <>
      <div
        inert={immersive}
        className={`transition-[opacity,visibility] duration-(--duration-move) ${immersive ? "invisible opacity-0" : ""}`}
      >
        {children}
        <FocusPill />
      </div>
      <FocusOverlay />
    </>
  );
}
