"use client";

import { motion } from "motion/react";
import type { Ref } from "react";
import { formatDay, formatTime, type CivilDate } from "@/lib/dates";
import { fadeOut, springs } from "@/lib/motion";
import type { Task } from "@/lib/tasks";

type Props = {
  ref?: Ref<HTMLLIElement>;
  task: Task;
  today: CivilDate;
  late: boolean;
  onToggle: () => void;
  onOpen: () => void;
};

export function TaskRow({ ref, task, today, late, onToggle, onOpen }: Props) {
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
      <label className="grid w-12 shrink-0 cursor-pointer place-items-center">
        <span className="sr-only">Fait : {task.title}</span>
        <input type="checkbox" checked={done} onChange={onToggle} className="peer sr-only" />
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="pressable group size-6 rounded-full border-[1.5px] border-ink-muted text-night peer-checked:border-ice peer-checked:bg-ice peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus peer-checked:[&>path]:scale-100 peer-checked:[&>path]:opacity-100"
        >
          <path
            d="m7 12.500 3.500 3.500L17 9"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="origin-center scale-50 opacity-0 transition-[scale,opacity] duration-(--duration-press) ease-spring"
          />
        </svg>
      </label>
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
          {late && (
            <span className="block text-sm text-alert">
              En retard{task.date !== today && ` · ${formatDay(task.date, today)}`}
            </span>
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
