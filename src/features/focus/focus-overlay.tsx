"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { formatCountdown, type FocusState } from "@/lib/focus";
import { springs } from "@/lib/motion";
import { useFocus } from "./focus-provider";
import { Ring } from "./ring";
import { useRemaining } from "./use-remaining";

/** Plein écran : il ne reste que le paysage, l'anneau, le temps et la tâche. */
export function FocusOverlay() {
  const { session, finished, immersive, reduce } = useFocus();
  const shown = session ?? finished;

  useEffect(() => {
    if (!immersive) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") reduce();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [immersive, reduce]);

  return (
    <AnimatePresence>
      {immersive && shown && (
        <motion.div
          key="focus"
          role="dialog"
          aria-modal="true"
          aria-label="Focus"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={springs.fly}
          className="fixed inset-0 z-20 grid place-items-center overflow-y-auto px-5 py-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {session ? <Session session={session} /> : <Finished session={shown} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const primary = "pressable h-12 rounded-full bg-ink px-6 font-semibold text-night";
const secondary =
  "pressable h-12 rounded-full border border-glass-line bg-pill px-5 font-medium hover:bg-pill-strong";

function useFocusOnMount() {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return button;
}

function Session({ session }: { session: FocusState }) {
  const { pause, resume, reduce, stop } = useFocus();
  const remaining = useRemaining(session);
  const main = useFocusOnMount();
  const paused = session.status === "PAUSED";

  return (
    <div className="grid justify-items-center gap-10">
      <div className="w-(--focus-ring)">
        <Ring progress={1 - remaining / (session.durationMin * 60_000)}>
          <p
            role="timer"
            className="text-[length:calc(var(--focus-ring)*0.24)] leading-none font-extralight tracking-tight text-now tabular-nums"
          >
            {formatCountdown(remaining)}
          </p>
          {session.taskTitle && (
            <p className="mx-auto mt-4 line-clamp-2 max-w-[calc(var(--focus-ring)*0.66)] text-lg wrap-anywhere">
              {session.taskTitle}
            </p>
          )}
        </Ring>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button ref={main} type="button" onClick={paused ? resume : pause} className={primary}>
          {paused ? "Reprendre" : "Pause"}
        </button>
        <button type="button" onClick={reduce} className={secondary}>
          Réduire
        </button>
        <button type="button" onClick={stop} className={secondary}>
          Arrêter
        </button>
      </div>
    </div>
  );
}

function Finished({ session }: { session: FocusState }) {
  const { reduce } = useFocus();
  const main = useFocusOnMount();

  return (
    <div className="grid justify-items-center gap-10">
      <div className="w-(--focus-ring)">
        <Ring progress={1}>
          <p className="text-5xl font-extralight text-now">Terminé</p>
          <p className="mt-4 text-lg">{session.durationMin} minutes</p>
        </Ring>
      </div>
      <button ref={main} type="button" onClick={reduce} className={primary}>
        Revenir
      </button>
    </div>
  );
}
