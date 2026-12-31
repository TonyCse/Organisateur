"use client";

import { useState } from "react";
import type { Task } from "@/lib/tasks";
import { TaskSheet } from "./task-sheet";
import type { useTasks } from "./use-tasks";

type Store = Pick<ReturnType<typeof useTasks>, "edit" | "remove">;

/** Fiche commune à tous les écrans qui montrent des tâches. */
export function useTaskSheet({ edit, remove }: Store, afterDelete: () => void) {
  const [state, setState] = useState<{ task: Task | null; open: boolean }>({
    task: null,
    open: false,
  });

  return {
    openSheet: (task: Task) => setState({ task, open: true }),
    sheet: (
      <TaskSheet
        task={state.task}
        open={state.open}
        onClose={() => setState((current) => ({ ...current, open: false }))}
        onSave={edit}
        onDelete={(task) => {
          remove(task);
          // La ligne d'origine disparaît : l'écran choisit où rendre le focus.
          afterDelete();
        }}
      />
    ),
  };
}
