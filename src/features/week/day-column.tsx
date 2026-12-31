"use client";

import { useDroppable } from "@dnd-kit/core";
import { formatDayParts, formatLongDate, type CivilDate } from "@/lib/dates";
import type { Task } from "@/lib/tasks";
import { WeekCard } from "./week-card";

type Props = {
  day: CivilDate;
  isToday: boolean;
  tasks: Task[];
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
};

export function DayColumn({ day, isToday, tasks, onToggle, onOpen }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: day });
  const { name, number } = formatDayParts(day);

  return (
    <section
      ref={setNodeRef}
      aria-label={formatLongDate(day)}
      aria-current={isToday ? "date" : undefined}
      className="relative flex min-w-0 snap-start flex-col gap-2 rounded-control p-1.5"
    >
      {/* Seule l'opacité s'anime : la lueur est une couche à part. */}
      <span
        aria-hidden
        className={`absolute inset-0 rounded-control bg-selected transition-opacity duration-(--duration-press) ${isOver ? "" : "opacity-0"}`}
      />
      <h2
        aria-hidden
        className={`relative mx-1.5 mb-1 flex items-baseline gap-2 border-b-2 pt-1 pb-2 ${isToday ? "border-now" : "border-glass-line text-ink-soft"}`}
      >
        <span className="text-3xl font-extralight tabular-nums">{number}</span>
        <span className="font-medium">{name}</span>
      </h2>
      <ul className="relative grid gap-2">
        {tasks.map((task) => (
          <WeekCard
            key={task.id}
            task={task}
            onToggle={() => onToggle(task)}
            onOpen={() => onOpen(task)}
          />
        ))}
      </ul>
    </section>
  );
}
