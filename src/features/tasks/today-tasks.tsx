"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type ReactNode, type Ref } from "react";
import { useLocalNow } from "@/components/clock";
import { formatTime } from "@/lib/dates";
import { springs } from "@/lib/motion";
import { splitToday, type Task } from "@/lib/tasks";
import { Composer, type ComposerHandle } from "./composer";
import { TaskRow } from "./task-row";
import { TaskSheet } from "./task-sheet";
import { useTasks } from "./use-tasks";

const EXAMPLE = "appeler le vétérinaire à 18h30, sport à 20h, demain envoyer le devis";

type Props = {
  tasks: Task[];
  /** Autres widgets, posés à côté de la liste. */
  children?: ReactNode;
};

export function TodayTasks({ tasks: saved, children }: Props) {
  const { tasks, add, toggle, edit, remove } = useTasks(saved);
  const now = useLocalNow();
  const composer = useRef<ComposerHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [sheet, setSheet] = useState<{ task: Task | null; open: boolean }>({
    task: null,
    open: false,
  });

  const { late, next, done } = splitToday(tasks, now);
  const total = late.length + next.length + done.length;

  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      today={now.date}
      late={late.includes(task)}
      onToggle={() => toggle(task)}
      onOpen={() => setSheet({ task, open: true })}
    />
  );

  return (
    <>
      <Composer ref={composer} onSubmit={add} />

      <div className="grid items-end gap-4 self-end max-lg:max-w-xl lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_24rem_18rem] 2xl:grid-cols-[minmax(0,1fr)_24rem_19rem_15rem]">
        <section aria-labelledby="taches-titre" className="glass w-full rounded-panel p-3 pt-5">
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
          )}
        </section>
        {children}
      </div>

      <TaskSheet
        task={sheet.task}
        open={sheet.open}
        onClose={() => setSheet((current) => ({ ...current, open: false }))}
        onSave={edit}
        onDelete={(task) => {
          remove(task);
          // La ligne d'origine disparaît : le focus revient à la liste.
          heading.current?.focus();
        }}
      />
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
