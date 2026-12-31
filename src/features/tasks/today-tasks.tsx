"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, type ReactNode, type Ref } from "react";
import { useLocalNow } from "@/components/clock";
import { useOverflows } from "@/hooks/use-overflows";
import { formatTime } from "@/lib/dates";
import { springs } from "@/lib/motion";
import { splitToday, type Task } from "@/lib/tasks";
import { Composer, type ComposerHandle } from "./composer";
import { TaskRow } from "./task-row";
import { EXAMPLE } from "./example";
import { useTaskSheet } from "./use-task-sheet";
import { useTasks } from "./use-tasks";

type Props = {
  tasks: Task[];
  /** Phrase déjà saisie à l'arrivée. */
  initialText?: string;
  /** Autres widgets, posés à côté de la liste. */
  children?: ReactNode;
};

export function TodayTasks({ tasks: saved, initialText, children }: Props) {
  const { tasks, add, toggle, edit, remove } = useTasks(saved);
  const now = useLocalNow();
  const composer = useRef<ComposerHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const overflows = useOverflows(list);
  const { openSheet, sheet } = useTaskSheet({ edit, remove }, () => heading.current?.focus());

  const { late, next, done } = splitToday(tasks, now);
  const total = late.length + next.length + done.length;

  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      today={now.date}
      late={late.includes(task)}
      onToggle={() => toggle(task)}
      onOpen={() => openSheet(task)}
    />
  );

  return (
    <>
      <Composer ref={composer} initialText={initialText} onSubmit={add} />

      <div className="grid gap-4 self-end max-lg:max-w-xl lg:auto-rows-(--card-height) lg:grid-cols-[minmax(0,1fr)_23rem] 2xl:grid-cols-[minmax(0,1fr)_23rem_17rem_14.5rem]">
        <section aria-labelledby="taches-titre" className="glass flex min-h-(--card-height) w-full min-w-0 flex-col rounded-panel p-3 pt-5 lg:min-h-0">
          <div className="mb-3 flex items-baseline justify-between px-3">
            <h2 ref={heading} id="taches-titre" tabIndex={-1} className="text-lg font-medium outline-none">
              Tâches du jour
            </h2>
            {total > 0 && (
              <p className="text-ink-soft tabular-nums">
                {done.length} sur {total}
              </p>
            )}
          </div>

          {total === 0 ? (
            <div className="px-3 pt-4 pb-6">
              <p className="text-2xl font-extralight">Rien de prévu aujourd&apos;hui.</p>
              <button
                type="button"
                onClick={() => composer.current?.fill(EXAMPLE)}
                className="pressable mt-4 min-h-11 rounded-control border border-glass-line px-4 py-2.5 text-left text-ink-soft hover:bg-hover"
              >
                Essaie : « {EXAMPLE} »
              </button>
            </div>
          ) : (
            <motion.div
              ref={list}
              layoutScroll
              // Rogné seulement si besoin : une tâche ajoutée doit pouvoir voler jusqu'à la liste.
              className={`min-h-0 flex-1 ${overflows ? "lg:overflow-y-auto" : ""}`}
            >
              <ul className="relative">
                <AnimatePresence initial={false} mode="popLayout">
                  {late.map(row)}
                  {(late.length > 0 || next.length > 0) && (
                    <NowLine key="maintenant" minutes={now.minutes} />
                  )}
                  {next.map(row)}
                  {done.map(row)}
                </AnimatePresence>
              </ul>
            </motion.div>
          )}
        </section>
        {children}
      </div>

      {sheet}
    </>
  );
}

function NowLine({ ref, minutes }: { ref?: Ref<HTMLLIElement>; minutes: number }) {
  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={springs.move}
      className="flex h-9 items-center gap-3 px-3 text-sm font-medium text-now"
    >
      <span>Maintenant</span>
      <span aria-hidden className="h-px flex-1 bg-now opacity-50" />
      <time className="text-base tabular-nums">{formatTime(minutes)}</time>
    </motion.li>
  );
}
