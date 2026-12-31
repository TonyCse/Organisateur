"use client";

import { useDndMonitor, useDraggable } from "@dnd-kit/core";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { useRef } from "react";
import { TaskCheck } from "@/features/tasks/task-check";
import { formatTime } from "@/lib/dates";
import type { Task } from "@/lib/tasks";

type Props = { task: Task; onToggle: () => void; onOpen: () => void };

const surface = "relative rounded-control border border-glass-line";
const body = "block w-full px-3 pb-3 text-left";

export function WeekCard({ task, onToggle, onOpen }: Props) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: task.id,
    data: { day: task.date },
  });

  return (
    <li
      ref={setNodeRef}
      className={`${surface} bg-pill hover:bg-pill-strong ${isDragging ? "opacity-30" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        {...listeners}
        aria-describedby={attributes["aria-describedby"]}
        className={`${body} touch-manipulation rounded-control select-none [-webkit-touch-callout:none]`}
      >
        <CardText task={task} />
      </button>
      <TaskCheck task={task} onToggle={onToggle} className="absolute top-0 left-0 size-11" />
    </li>
  );
}

function CardText({ task }: { task: Task }) {
  const done = task.doneOn !== null;
  return (
    <>
      <span className="flex h-11 items-center pl-8 text-ink-soft tabular-nums">
        {task.timeMin !== null && formatTime(task.timeMin)}
      </span>
      <span
        className={`block wrap-anywhere hyphens-auto ${done ? "text-ink-muted line-through" : "font-medium"}`}
      >
        {task.title}
      </span>
    </>
  );
}

const MAX_TILT = 7;

/** Carte tenue : elle penche selon la vitesse du geste, puis se redresse. */
export function DraggedCard({ task }: { task: Task }) {
  const still = useReducedMotion();
  const tilt = useSpring(0, { visualDuration: 0.3, bounce: 0.3 });
  const last = useRef({ x: 0, time: 0 });
  const settle = useRef(0);

  useDndMonitor({
    onDragMove({ delta, activatorEvent }) {
      if (still || activatorEvent instanceof KeyboardEvent) return;
      const time = performance.now();
      const elapsed = Math.max(8, time - last.current.time);
      const speed = (delta.x - last.current.x) / elapsed;
      last.current = { x: delta.x, time };
      tilt.set(Math.max(-MAX_TILT, Math.min(MAX_TILT, speed * 6)));
      window.clearTimeout(settle.current);
      settle.current = window.setTimeout(() => tilt.set(0), 80);
    },
  });

  return (
    <motion.div
      style={{ rotate: tilt }}
      className={`${surface} h-full cursor-grabbing border-t-glass-edge bg-night`}
    >
      <div className={body}>
        <CardText task={task} />
      </div>
      <TaskCheck task={task} onToggle={() => {}} className="absolute top-0 left-0 size-11" />
    </motion.div>
  );
}
