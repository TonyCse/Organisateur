"use client";

import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useLocalNow } from "@/components/clock";
import { SearchIcon } from "@/components/icons";
import { groupTasks, matchesSearch, type Task } from "@/lib/tasks";
import { EXAMPLE, EXAMPLE_LINK } from "./example";
import { TaskRow } from "./task-row";
import { useTaskSheet } from "./use-task-sheet";
import { useTasks } from "./use-tasks";

const groups = [
  { key: "late", title: "En retard" },
  { key: "upcoming", title: "À venir" },
  { key: "undated", title: "Sans date" },
  { key: "done", title: "Faites" },
] as const;

/** Un long historique ne doit pas ralentir l'écran. */
const PAGE = 50;

const buttonClass =
  "pressable min-h-11 rounded-control border border-glass-line px-4 py-2.5 text-left text-ink-soft hover:bg-hover";

export function AllTasks({ tasks: saved }: { tasks: Task[] }) {
  const { tasks, toggle, edit, remove } = useTasks(saved);
  const now = useLocalNow();
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const { openSheet, sheet } = useTaskSheet({ edit, remove }, () => field.current?.focus());

  const found = tasks.filter((task) => matchesSearch(task.title, query.trim()));
  const grouped = groupTasks(found, now);

  if (tasks.length === 0) {
    return (
      <div className="glass rounded-panel p-6">
        <p className="text-2xl font-extralight">Aucune tâche pour l&apos;instant.</p>
        <Link href={EXAMPLE_LINK} className={`${buttonClass} mt-4 block w-fit`}>
          Essaie : « {EXAMPLE} »
        </Link>
        {sheet}
      </div>
    );
  }

  return (
    <>
      <div className="glass flex items-center rounded-panel pl-4 text-ink-soft has-[input:focus-visible]:border-focus">
        <SearchIcon />
        <input
          ref={field}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Chercher une tâche"
          placeholder="Chercher"
          autoComplete="off"
          enterKeyHint="search"
          className="h-14 min-w-0 flex-1 bg-transparent px-3 text-lg text-ink outline-none placeholder:text-ink-soft"
        />
      </div>
      <p role="status" className="sr-only">
        {query.trim() && `${found.length} ${found.length > 1 ? "tâches trouvées" : "tâche trouvée"}`}
      </p>

      {found.length === 0 && (
        <div className="glass rounded-panel p-6">
          <p className="text-2xl font-extralight wrap-anywhere">
            Aucune tâche avec « {query.trim()} ».
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              field.current?.focus();
            }}
            className={`${buttonClass} mt-4`}
          >
            Effacer la recherche
          </button>
        </div>
      )}

      {groups.map(({ key, title }) => {
        const list = grouped[key];
        if (list.length === 0) return null;
        const shown = key === "done" ? list.slice(0, limit) : list;
        return (
          <section
            key={key}
            aria-labelledby={`groupe-${key}`}
            className="glass rounded-panel p-3 pt-5"
          >
            <div className="mb-2 flex items-baseline justify-between px-3">
              <h2 id={`groupe-${key}`} className="text-lg font-medium">
                {title}
              </h2>
              <p className="text-ink-soft tabular-nums">{list.length}</p>
            </div>
            <ul className="relative">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today={now.date}
                    late={key === "late"}
                    showDay
                    onToggle={() => toggle(task)}
                    onOpen={() => openSheet(task)}
                  />
                ))}
              </AnimatePresence>
            </ul>
            {shown.length < list.length && (
              <button
                type="button"
                onClick={() => setLimit((current) => current + PAGE)}
                className={`${buttonClass} m-3`}
              >
                Afficher la suite
              </button>
            )}
          </section>
        );
      })}
      {sheet}
    </>
  );
}
