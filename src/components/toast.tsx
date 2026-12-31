"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fadeOut, springs } from "@/lib/motion";

type Toast = {
  message: string;
  tone?: "info" | "error";
  action?: { label: string; run: () => void };
};
type Entry = Toast & { id: number };

const DURATION_MS = 6000;
const MAX_VISIBLE = 3;

const ToastContext = createContext<((toast: Toast) => void) | null>(null);

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast hors de ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(0);

  const show = useCallback((toast: Toast) => {
    const id = nextId.current++;
    setEntries((list) => [...list, { ...toast, id }].slice(-MAX_VISIBLE));
  }, []);
  const dismiss = useCallback((id: number) => {
    setEntries((list) => list.filter((entry) => entry.id !== id));
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <ol
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-2 md:bottom-6 md:left-64"
      >
        <AnimatePresence>
          {entries.map((entry) => (
            <ToastItem key={entry.id} entry={entry} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </ol>
    </ToastContext>
  );
}

function ToastItem({ entry, onDismiss }: { entry: Entry; onDismiss: (id: number) => void }) {
  const [held, setHeld] = useState(false);
  const { id, message, tone, action } = entry;

  // Survoler ou atteindre au clavier suspend la disparition.
  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => onDismiss(id), DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [held, id, onDismiss]);

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: fadeOut }}
      transition={springs.move}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="pointer-events-auto flex min-h-12 max-w-full items-center gap-2 rounded-control border border-glass-line border-t-glass-edge bg-night px-4"
    >
      <span className={`py-2 wrap-anywhere ${tone === "error" ? "text-alert" : ""}`}>{message}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            onDismiss(id);
            action.run();
          }}
          className="pressable -mr-2 h-11 shrink-0 rounded-control px-3 font-semibold text-ice hover:bg-hover"
        >
          {action.label}
        </button>
      )}
    </motion.li>
  );
}
