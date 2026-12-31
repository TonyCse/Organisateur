"use client";

import { motion } from "motion/react";
import type { Ref } from "react";
import { formatDay, formatTime, type CivilDate } from "@/lib/dates";
import { fadeOut, springs } from "@/lib/motion";
import type { Task } from "@/lib/tasks";
import { TaskCheck } from "./task-check";

type Props = {
  ref?: Ref<HTMLLIElement>;
  task: Task;
  today: CivilDate;
  late: boolean;
  /** Affiche le jour sous l'intitulé, utile hors de la liste du jour. */
  showDay?: boolean;
  onToggle: () => void;
  onOpen: () => void;
};

export function TaskRow({ ref, task, today, late, showDay, onToggle, onOpen }: Props) {
  const done = task.doneOn !== null;

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fadeOut }}
      transition={springs.move}
      className="flex items-stretch rounded-control hover:bg-hover"
    >
      <TaskCheck task={task} onToggle={onToggle} className="w-12 shrink-0" />
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="flex min-h-13 min-w-0 flex-1 items-center gap-4 rounded-control py-2 pr-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <motion.span
            layoutId={`title-${task.id}`}
            layout="position"
            transition={springs.fly}
            className={`block w-fit wrap-anywhere ${done ? "text-ink-muted line-through" : "font-medium"}`}
          >
            {task.title}
          </motion.span>
          {late ? (
            <span className="block text-sm text-alert">
              En retard{task.date !== today && ` · ${formatDay(task.date, today)}`}
            </span>
          ) : (
            showDay &&
            task.date !== null && (
              <span className="block text-sm text-ink-soft first-letter:uppercase">
                {formatDay(task.date, today)}
              </span>
            )
          )}
        </span>
        {task.timeMin !== null && (
          <motion.time
            layoutId={`time-${task.id}`}
            layout="position"
            transition={springs.fly}
            className={`shrink-0 tabular-nums ${done ? "text-ink-muted" : "text-ink-soft"}`}
          >
            {formatTime(task.timeMin)}
          </motion.time>
        )}
      </button>
    </motion.li>
  );
}
