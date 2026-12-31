"use client";

import { useState } from "react";
import { durations, formatCountdown, type Duration, type FocusState } from "@/lib/focus";
import type { Task } from "@/lib/tasks";
import { useFocus } from "./focus-provider";
import { Ring } from "./ring";
import { useRemaining } from "./use-remaining";

const NO_TASK = "";

export function FocusWidget({ tasks }: { tasks: Task[] }) {
  const { session, start } = useFocus();
  const [duration, setDuration] = useState<Duration>(25);
  const [taskId, setTaskId] = useState(NO_TASK);
  const open = tasks.filter((task) => task.doneOn === null);
  const chosen = open.find((task) => task.id === taskId) ?? null;

  return (
    <section
      aria-labelledby="focus-titre"
      className="glass flex min-h-(--card-height) w-full flex-col items-center rounded-panel p-5"
    >
      <div className="mb-4 flex w-full items-center justify-between gap-2">
        <h2 id="focus-titre" className="text-lg font-medium">
          Focus
        </h2>
        {!session && (
          <fieldset className="-my-2 -mr-2 flex">
            <legend className="sr-only">Durée en minutes</legend>
            {durations.map((value) => (
              <label
                key={value}
                className="pressable grid size-11 cursor-pointer place-items-center rounded-control text-ink-soft tabular-nums has-checked:bg-selected has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus"
              >
                <input
                  type="radio"
                  name="duree"
                  className="sr-only"
                  aria-label={`${value} minutes`}
                  checked={duration === value}
                  onChange={() => setDuration(value)}
                />
                {value}
              </label>
            ))}
          </fieldset>
        )}
      </div>

      {session ? (
        <Running session={session} />
      ) : (
        <>
          <div className="w-36">
            <Ring>
              <button
                type="button"
                onClick={() => start(duration, chosen)}
                className="pressable grid size-32 place-content-center rounded-full hover:bg-hover"
              >
                <span className="text-4xl font-extralight tabular-nums">
                  {formatCountdown(duration * 60_000)}
                </span>
                <span className="font-medium">
                  Lancer<span className="sr-only"> un focus de {duration} minutes</span>
                </span>
              </button>
            </Ring>
          </div>
          {open.length > 0 && (
            <select
              value={chosen?.id ?? NO_TASK}
              onChange={(event) => setTaskId(event.target.value)}
              aria-label="Tâche du focus"
              className="mt-3 h-11 w-full truncate rounded-control border-r-8 border-transparent bg-hover pl-3 text-base text-ink-soft [&>option]:bg-night"
            >
              <option value={NO_TASK}>Sans tâche liée</option>
              {open.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          )}
        </>
      )}
    </section>
  );
}

function Running({ session }: { session: FocusState }) {
  const { pause, resume, expand, stop } = useFocus();
  const remaining = useRemaining(session);
  const paused = session.status === "PAUSED";
  const action = "pressable h-11 rounded-control px-3 text-ink-soft hover:bg-hover hover:text-ink";

  return (
    <>
      <div className="w-36">
        <Ring progress={1 - remaining / (session.durationMin * 60_000)}>
          <button
            type="button"
            onClick={paused ? resume : pause}
            className="pressable grid size-32 place-content-center rounded-full hover:bg-hover"
          >
            <span className="text-4xl font-extralight text-now tabular-nums">
              {formatCountdown(remaining)}
            </span>
            <span className="font-medium">{paused ? "Reprendre" : "Pause"}</span>
          </button>
        </Ring>
      </div>
      <div className="mt-3 flex">
        <button type="button" onClick={expand} className={action}>
          Agrandir
        </button>
        <button type="button" onClick={stop} className={action}>
          Arrêter
        </button>
      </div>
    </>
  );
}
