"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DropAnimation,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLocalNow } from "@/components/clock";
import { EXAMPLE, EXAMPLE_LINK } from "@/features/tasks/example";
import { useTaskSheet } from "@/features/tasks/use-task-sheet";
import { useTasks } from "@/features/tasks/use-tasks";
import { formatLongDate, weekDays, type CivilDate } from "@/lib/dates";
import { dragAccessibility } from "@/lib/drag";
import { compareTasks, type Task } from "@/lib/tasks";
import { DayColumn } from "./day-column";
import { DraggedCard } from "./week-card";

// À la souris et au doigt, la colonne sous le pointeur ; au clavier, la plus proche.
const collision: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCenter(args);

/** Les flèches sautent d'une colonne à l'autre plutôt que de glisser au pixel. */
const byColumn: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.code];
  if (!step) return undefined;
  event.preventDefault();
  const days = [...context.droppableRects.keys()].sort();
  // Juste après la saisie, aucune colonne n'est encore survolée : on part de la sienne.
  const from = days.indexOf(context.over?.id ?? context.active?.data.current?.day);
  const origin = context.droppableRects.get(days[from] ?? "");
  const target = context.droppableRects.get(days[from + step] ?? "");
  if (!origin || !target) return undefined;
  // Un décalage plutôt qu'une position : la carte n'est pas toujours déjà mesurée.
  return { x: currentCoordinates.x + target.left - origin.left, y: currentCoordinates.y };
};

const dropAnimation: DropAnimation = {
  duration: 380,
  easing: "cubic-bezier(0.3, 1.45, 0.55, 1)",
};

type Props = { start: CivilDate; tasks: Task[] };

export function WeekBoard({ start, tasks: saved }: Props) {
  const { tasks, toggle, edit, move, remove } = useTasks(saved);
  const { date: today } = useLocalNow();
  const scroller = useRef<HTMLDivElement>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const { openSheet, sheet } = useTaskSheet({ edit, remove }, () => scroller.current?.focus());

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Appui long : un geste rapide continue de faire défiler les jours.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: byColumn,
      // Entrée reste libre pour ouvrir la fiche.
      keyboardCodes: {
        start: [KeyboardCode.Space],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    }),
  );

  // Sur petit écran, la semaine s'ouvre sur le jour présent.
  useEffect(() => {
    const box = scroller.current;
    const column = box?.querySelector<HTMLElement>("[aria-current=date]");
    if (box && column) box.scrollLeft = column.offsetLeft - box.clientLeft;
  }, []);

  const dragged = tasks.find((task) => task.id === draggedId);
  const name = (id: string | number) =>
    tasks.find((task) => task.id === id)?.title ?? formatLongDate(String(id));

  return (
    <DndContext
      id="semaine"
      sensors={sensors}
      collisionDetection={collision}
      accessibility={dragAccessibility(name)}
      onDragStart={({ active }) => setDraggedId(String(active.id))}
      onDragCancel={() => setDraggedId(null)}
      onDragEnd={({ active, over }) => {
        setDraggedId(null);
        const task = tasks.find((item) => item.id === active.id);
        if (task && over) move(task, String(over.id));
      }}
    >
      <div className="grid min-w-0 grid-rows-[1fr_auto] gap-4">
        <div className="glass min-w-0 rounded-panel p-2">
          <div
            ref={scroller}
            tabIndex={-1}
            role="group"
            aria-label="Jours de la semaine"
            className={`relative grid h-full auto-cols-[82%] grid-flow-col overflow-x-auto overscroll-x-contain rounded-control outline-none sm:auto-cols-[minmax(7.5rem,1fr)] ${
              dragged ? "" : "snap-x snap-mandatory sm:snap-none"
            }`}
          >
            {weekDays(start).map((day) => (
              <DayColumn
                key={day}
                day={day}
                isToday={day === today}
                tasks={tasks.filter((task) => task.date === day).sort(compareTasks)}
                onToggle={toggle}
                onOpen={openSheet}
              />
            ))}
          </div>
        </div>
        {tasks.length === 0 && (
          <p className="text-ink">
            Rien cette semaine.{" "}
            <Link
              href={EXAMPLE_LINK}
              className="inline-block py-2.5 text-ink underline decoration-ink-muted underline-offset-4"
            >
              Essaie : « {EXAMPLE} »
            </Link>
          </p>
        )}
      </div>

      {/* Hors de la plaque de verre, dont le flou piégerait la position fixe. */}
      <DragOverlay dropAnimation={dropAnimation}>
        {dragged && <DraggedCard task={dragged} />}
      </DragOverlay>
      {sheet}
    </DndContext>
  );
}
