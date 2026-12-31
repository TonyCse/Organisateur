"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/toast";
import { springs } from "@/lib/motion";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={springs.move}>
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
}
