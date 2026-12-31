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
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { fadeOut, springs } from "@/lib/motion";

type Toast = {
  message: string;
  tone?: "info" | "error";
  action?: { label: string; run: () => void };
  /** Appelé si le message disparaît sans que l'action ait été choisie. */
  onExpire?: () => void;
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

const ToastHostContext = createContext<((host: HTMLElement | null) => void) | null>(null);

/** Un dialogue modal rend le reste inerte : tant qu'il est ouvert, il porte les messages. */
export function useToastHost(host: RefObject<HTMLElement | null>, active: boolean) {
  const setHost = useContext(ToastHostContext);
  useEffect(() => {
    if (!active) return;
    setHost?.(host.current);
    return () => setHost?.(null);
  }, [active, host, setHost]);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [host, setHost] = useState<HTMLElement | null>(null);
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
      <ToastHostContext value={setHost}>{children}</ToastHostContext>
      {host ? createPortal(<ToastList entries={entries} onDismiss={dismiss} />, host) : (
        <ToastList entries={entries} onDismiss={dismiss} />
      )}
    </ToastContext>
  );
}

function ToastList({ entries, onDismiss }: { entries: Entry[]; onDismiss: (id: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  // « popover » place la liste au premier plan, hors du rognage du dialogue.
  useEffect(() => list.current?.showPopover(), []);

  return (
    <ol
      ref={list}
      popover="manual"
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-auto bottom-[calc(6rem+env(safe-area-inset-bottom))] z-30 m-0 flex h-auto w-auto flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-0 text-ink md:bottom-6 md:left-64"
    >
      <AnimatePresence>
        {entries.map((entry) => (
          <ToastItem key={entry.id} entry={entry} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </ol>
  );
}

function ToastItem({ entry, onDismiss }: { entry: Entry; onDismiss: (id: number) => void }) {
  const [held, setHeld] = useState(false);
  const { id, message, tone, action, onExpire } = entry;

  // Survoler ou atteindre au clavier suspend la disparition.
  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => {
      onDismiss(id);
      onExpire?.();
    }, DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [held, id, onDismiss, onExpire]);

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
