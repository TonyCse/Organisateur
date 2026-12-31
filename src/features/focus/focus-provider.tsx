"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useOptimistic,
  useState,
  type ReactNode,
} from "react";
import { useToast } from "@/components/toast";
import { useSave } from "@/hooks/use-save";
import { pause, remainingMs, resume, type Duration, type FocusState } from "@/lib/focus";
import * as actions from "@/server/actions/focus";
import { playChime, unlockChime } from "./chime";
import { setImmersive, useImmersive } from "./immersive";

type FocusStore = {
  session: FocusState | null;
  /** Session qui vient d'arriver à son terme, à saluer en plein écran. */
  finished: FocusState | null;
  immersive: boolean;
  start: (durationMin: Duration, task: { id: string; title: string } | null) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  expand: () => void;
  reduce: () => void;
};

const FocusContext = createContext<FocusStore | null>(null);

export function useFocus(): FocusStore {
  const store = useContext(FocusContext);
  if (!store) throw new Error("useFocus hors de FocusProvider");
  return store;
}

type Props = { session: FocusState | null; children: ReactNode };

export function FocusProvider({ session: saved, children }: Props) {
  const [current, change] = useOptimistic(saved, (_, next: FocusState | null) => next);
  const [finished, setFinished] = useState<FocusState | null>(null);
  const fullscreen = useImmersive();
  const save = useSave();
  const toast = useToast();

  // Close localement avant même la réponse du serveur, ou sans réseau.
  const session = current?.id === finished?.id ? null : current;
  const immersive = fullscreen && (session !== null || finished !== null);

  const finish = useCallback(
    (done: FocusState) => {
      playChime();
      setFinished(done);
      // En plein écran, l'anneau « Terminé » suffit.
      if (!fullscreen) toast({ message: `Focus de ${done.durationMin} min terminé` });
      save(
        () => {},
        () => actions.finishFocus(done.id),
      );
    },
    [fullscreen, save, toast],
  );

  useEffect(() => {
    if (session?.status !== "RUNNING") return;
    const timer = window.setTimeout(() => finish(session), remainingMs(session, Date.now()));
    return () => window.clearTimeout(timer);
  }, [session, finish]);

  const store: FocusStore = {
    session,
    finished,
    immersive,
    start(durationMin, task) {
      unlockChime();
      setFinished(null);
      setImmersive(true);
      const id = crypto.randomUUID();
      save(
        () =>
          change({
            id,
            durationMin,
            status: "RUNNING",
            endsAt: Date.now() + durationMin * 60_000,
            remainingSec: null,
            taskTitle: task?.title ?? null,
          }),
        () => actions.startFocus({ id, durationMin, taskId: task?.id ?? null }),
        () => setImmersive(false),
      );
    },
    pause() {
      if (!session) return;
      save(
        () => change(pause(session, Date.now())),
        () => actions.pauseFocus(session.id),
      );
    },
    resume() {
      if (!session) return;
      unlockChime();
      save(
        () => change(resume(session, Date.now())),
        () => actions.resumeFocus(session.id),
      );
    },
    stop() {
      setImmersive(false);
      if (!session) return;
      save(
        () => change(null),
        () => actions.stopFocus(session.id),
      );
    },
    expand() {
      unlockChime();
      setImmersive(true);
    },
    // `finished` reste en mémoire : l'oublier relancerait la fin de la session.
    reduce: () => setImmersive(false),
  };

  return <FocusContext value={store}>{children}</FocusContext>;
}
