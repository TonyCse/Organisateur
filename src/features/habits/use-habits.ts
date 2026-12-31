"use client";

import { useOptimistic } from "react";
import { useLocalNow } from "@/components/clock";
import { useToast } from "@/components/toast";
import { useSave } from "@/hooks/use-save";
import type { Habit } from "@/lib/habits";
import * as actions from "@/server/actions/habits";

export function useHabits(saved: Habit[]) {
  const [habits, change] = useOptimistic(
    saved,
    (current, update: (habits: Habit[]) => Habit[]) => update(current),
  );
  const { date: today } = useLocalNow();
  const toast = useToast();
  const save = useSave();

  const patch = (id: string, values: Partial<Habit>) =>
    change((list) => list.map((habit) => (habit.id === id ? { ...habit, ...values } : habit)));

  const setArchived = (habit: Habit, archived: boolean) =>
    save(
      () => patch(habit.id, { archived }),
      () => actions.updateHabit({ id: habit.id, archived }),
    );

  return {
    habits,
    add(title: string, onFail: () => void) {
      const id = crypto.randomUUID();
      const position = Math.max(0, ...habits.map((habit) => habit.position)) + 1;
      save(
        () => change((list) => [...list, { id, title, position, archived: false, days: [] }]),
        () => actions.createHabit({ id, title }),
        onFail,
      );
    },
    check(habit: Habit) {
      const done = !habit.days.includes(today);
      const days = done ? [...habit.days, today] : habit.days.filter((day) => day !== today);
      save(
        () => patch(habit.id, { days }),
        () => actions.checkHabit({ id: habit.id, done }),
      );
    },
    rename(habit: Habit, title: string) {
      save(
        () => patch(habit.id, { title }),
        () => actions.updateHabit({ id: habit.id, title }),
      );
    },
    reorder(ordered: Habit[]) {
      const ids = ordered.map((habit) => habit.id);
      save(
        () => change((list) => [...ordered, ...list.filter((habit) => !ids.includes(habit.id))]),
        () => actions.reorderHabits(ids),
      );
    },
    archive(habit: Habit) {
      setArchived(habit, true);
      toast({
        message: `« ${habit.title} » archivé`,
        action: { label: "Annuler", run: () => setArchived(habit, false) },
      });
    },
    restore: (habit: Habit) => setArchived(habit, false),
  };
}
