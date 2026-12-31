"use client";

import { useOptimistic, useTransition } from "react";
import { useLocalNow } from "@/components/clock";
import { useToast } from "@/components/toast";
import { formatDay } from "@/lib/dates";
import type { NewTask, Task } from "@/lib/tasks";
import * as actions from "@/server/actions/tasks";
import type { ActionResult } from "@/server/actions/result";

type Change =
  | { type: "add"; tasks: Task[] }
  | { type: "patch"; id: string; patch: Partial<Task> }
  | { type: "remove"; id: string };

function apply(tasks: Task[], change: Change): Task[] {
  switch (change.type) {
    case "add": {
      const ids = new Set(change.tasks.map((task) => task.id));
      return [...tasks.filter((task) => !ids.has(task.id)), ...change.tasks];
    }
    case "patch":
      return tasks.map((task) => (task.id === change.id ? { ...task, ...change.patch } : task));
    case "remove":
      return tasks.filter((task) => task.id !== change.id);
  }
}

/**
 * Tâches affichées aussitôt, enregistrées ensuite. En cas d'échec, React
 * revient de lui-même à la dernière version connue du serveur.
 */
export function useTasks(saved: Task[]) {
  const [tasks, change] = useOptimistic(saved, apply);
  const [, startTransition] = useTransition();
  const now = useLocalNow();
  const toast = useToast();

  const run = (optimistic: Change, save: () => Promise<ActionResult>, onFail?: () => void) =>
    startTransition(async () => {
      change(optimistic);
      const result = await save().catch(
        (): ActionResult => ({ ok: false, error: "Connexion perdue. Rien n'a été enregistré." }),
      );
      if (result.ok) return;
      toast({ message: result.error, tone: "error" });
      onFail?.();
    });

  const restore = (task: Task) =>
    run({ type: "add", tasks: [task] }, () => actions.restoreTask(task.id));

  return {
    tasks,
    add(created: NewTask[], onFail: () => void) {
      const last = Math.max(0, ...tasks.map((task) => task.position));
      const optimistic = created.map((task, i) => ({
        ...task,
        doneOn: null,
        position: last + 1 + i,
      }));
      run({ type: "add", tasks: optimistic }, () => actions.createTasks(created), onFail);

      const elsewhere = created.filter((task) => task.date !== now.date);
      const [first] = elsewhere;
      if (!first) return;
      toast({
        message:
          elsewhere.length === 1
            ? `${first.title} : ${formatDay(first.date, now.date)}`
            : `${elsewhere.length} tâches ajoutées à d'autres jours`,
      });
    },
    toggle(task: Task) {
      const done = task.doneOn === null;
      run({ type: "patch", id: task.id, patch: { doneOn: done ? now.date : null } }, () =>
        actions.updateTask({ id: task.id, done }),
      );
    },
    edit(task: Task, patch: Pick<Task, "title" | "date" | "timeMin">) {
      run({ type: "patch", id: task.id, patch }, () =>
        actions.updateTask({ id: task.id, ...patch }),
      );
      if (patch.date !== task.date) {
        toast({ message: `${patch.title} : ${formatDay(patch.date, now.date)}` });
      }
    },
    remove(task: Task) {
      run({ type: "remove", id: task.id }, () => actions.deleteTask(task.id));
      toast({
        message: "Tâche supprimée",
        action: { label: "Annuler", run: () => restore(task) },
      });
    },
  };
}
