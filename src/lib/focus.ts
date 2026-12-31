import { z } from "zod";

export const durations = [25, 50, 90] as const;
export type Duration = (typeof durations)[number];

export type FocusState = {
  id: string;
  durationMin: number;
  status: "RUNNING" | "PAUSED";
  /** Heure de fin (ms). Seule source du temps restant tant que ça tourne. */
  endsAt: number | null;
  /** Secondes restantes, figées pendant une pause. */
  remainingSec: number | null;
  taskTitle: string | null;
};

const id = z.uuid();
export const focusIdSchema = id;
export const startFocusSchema = z.strictObject({
  id,
  durationMin: z.literal(durations),
  taskId: id.nullable(),
});
export type StartFocus = z.infer<typeof startFocusSchema>;

/** Temps restant, calculé depuis l'heure de fin : ni rechargement ni veille ne le faussent. */
export function remainingMs(state: FocusState, now: number): number {
  const total = state.durationMin * 60_000;
  const left =
    state.status === "PAUSED" ? (state.remainingSec ?? 0) * 1000 : (state.endsAt ?? now) - now;
  return Math.min(total, Math.max(0, left));
}

/** 5 400 000 → « 90:00 » */
export function formatCountdown(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function pause(state: FocusState, now: number): FocusState {
  return {
    ...state,
    status: "PAUSED",
    remainingSec: Math.ceil(remainingMs(state, now) / 1000),
    endsAt: null,
  };
}

export function resume(state: FocusState, now: number): FocusState {
  return { ...state, status: "RUNNING", endsAt: now + remainingMs(state, now), remainingSec: null };
}
