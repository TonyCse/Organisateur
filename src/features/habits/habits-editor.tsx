"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, type FormEvent } from "react";
import { GripIcon } from "@/components/icons";
import { dragAccessibility } from "@/lib/drag";
import { MAX_HABIT_TITLE, type Habit } from "@/lib/habits";
import type { useHabits } from "./use-habits";

type Store = ReturnType<typeof useHabits>;

const inputClass =
  "h-12 min-w-0 flex-1 rounded-control border border-glass-line bg-hover px-4 text-base";

export function HabitsEditor({ store }: { store: Store }) {
  const active = store.habits.filter((habit) => !habit.archived);
  const archived = store.habits.filter((habit) => habit.archived);
  const [title, setTitle] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (!value) return;
    setTitle("");
    store.add(value, () => setTitle((current) => current || value));
  };

  const onDragEnd = ({ active: moved, over }: DragEndEvent) => {
    if (!over || moved.id === over.id) return;
    const from = active.findIndex((habit) => habit.id === moved.id);
    const to = active.findIndex((habit) => habit.id === over.id);
    store.reorder(arrayMove(active, from, to));
  };

  return (
    <>
      {active.length > 0 && (
        <DndContext
          id="rituels"
          sensors={sensors}
          collisionDetection={closestCenter}
          // Liste verticale : inutile de laisser dériver sur le côté.
          modifiers={[({ transform }) => ({ ...transform, x: 0 })]}
          accessibility={dragAccessibility((id) => active.find((h) => h.id === id)?.title ?? "")}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={active} strategy={verticalListSortingStrategy}>
            <ul className="grid gap-2">
              {active.map((habit) => (
                <EditorRow key={habit.id} habit={habit} store={store} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_HABIT_TITLE}
          aria-label="Nouveau rituel"
          placeholder="Nouveau rituel"
          autoComplete="off"
          className={`${inputClass} placeholder:text-ink-muted`}
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="pressable h-12 rounded-control bg-ink px-5 font-semibold text-night disabled:cursor-default disabled:bg-selected disabled:text-ink-soft"
        >
          Ajouter
        </button>
      </form>

      {archived.length > 0 && (
        <section aria-labelledby="rituels-archives">
          <h3 id="rituels-archives" className="mb-1 font-medium text-ink-soft">
            Archivés
          </h3>
          <ul>
            {archived.map((habit) => (
              <li key={habit.id} className="flex min-h-11 items-center justify-between gap-3">
                <span className="min-w-0 truncate text-ink-soft">{habit.title}</span>
                <button
                  type="button"
                  onClick={() => store.restore(habit)}
                  aria-label={`Rétablir : ${habit.title}`}
                  className="pressable -mr-3 h-11 shrink-0 rounded-control px-3 text-ice hover:bg-hover"
                >
                  Rétablir
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function EditorRow({ habit, store }: { habit: Habit; store: Store }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: habit.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center gap-1 ${isDragging ? "relative z-10 rounded-control bg-pill-strong" : ""}`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Déplacer : ${habit.title}`}
        className="grid h-12 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-control text-ink-soft"
      >
        <GripIcon />
      </button>
      <input
        // Remonté si le nom change ailleurs ou si l'enregistrement échoue.
        key={habit.title}
        defaultValue={habit.title}
        maxLength={MAX_HABIT_TITLE}
        aria-label={`Renommer : ${habit.title}`}
        autoComplete="off"
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        onBlur={(event) => {
          const value = event.target.value.trim();
          if (!value) event.target.value = habit.title;
          else if (value !== habit.title) store.rename(habit, value);
        }}
        className={inputClass}
      />
      <button
        type="button"
        onClick={() => store.archive(habit)}
        aria-label={`Archiver : ${habit.title}`}
        className="pressable h-12 shrink-0 rounded-control px-3 text-ink-soft hover:bg-hover"
      >
        Archiver
      </button>
    </li>
  );
}
