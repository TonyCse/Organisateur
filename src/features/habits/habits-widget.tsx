"use client";

import { useState } from "react";
import { useLocalNow } from "@/components/clock";
import { CheckIcon } from "@/components/icons";
import { Sheet } from "@/components/sheet";
import { formatLongDate } from "@/lib/dates";
import { lastSevenDays, type Habit } from "@/lib/habits";
import { HabitsEditor } from "./habits-editor";
import { useHabits } from "./use-habits";

const EXAMPLE = "Lire 20 pages";

export function HabitsWidget({ habits: saved }: { habits: Habit[] }) {
  const store = useHabits(saved);
  const [editing, setEditing] = useState(false);
  const active = store.habits.filter((habit) => !habit.archived);

  return (
    <section aria-labelledby="rituels-titre" className="glass flex min-h-(--card-height) w-full min-w-0 flex-col rounded-panel p-5 lg:min-h-0">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="rituels-titre" className="text-lg font-medium">
          Rituels
        </h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-haspopup="dialog"
          aria-label="Modifier les rituels"
          className="-my-3 -mr-2 h-11 rounded-control px-2 text-ink-soft hover:text-ink"
        >
          Modifier
        </button>
      </div>

      {active.length === 0 ? (
        <div className="pt-1">
          <p className="text-ink-soft">Ce que tu veux tenir chaque jour.</p>
          <button
            type="button"
            onClick={() => store.add(EXAMPLE, () => {})}
            className="pressable mt-3 h-11 rounded-control border border-glass-line px-4 text-ink-soft hover:bg-hover"
          >
            Ajouter « {EXAMPLE} »
          </button>
        </div>
      ) : (
        <ul className="@container -mr-2 min-h-0 flex-1 pr-2 lg:overflow-y-auto">
          {active.map((habit) => (
            <HabitRow key={habit.id} habit={habit} onCheck={() => store.check(habit)} />
          ))}
        </ul>
      )}

      <Sheet title="Rituels" open={editing} onClose={() => setEditing(false)}>
        <HabitsEditor store={store} />
      </Sheet>
    </section>
  );
}

function HabitRow({ habit, onCheck }: { habit: Habit; onCheck: () => void }) {
  const { date: today } = useLocalNow();
  const week = lastSevenDays(today);
  const past = week.slice(0, -1);
  const kept = week.filter((day) => habit.days.includes(day)).length;

  return (
    <li className="flex min-h-11 items-center justify-between gap-x-3 @max-[16rem]:flex-col @max-[16rem]:items-stretch @max-[16rem]:pb-1">
      <span className="min-w-0 truncate" title={habit.title}>
        {habit.title}
        <span className="sr-only">, {kept} jours sur les 7 derniers</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 @max-[16rem]:justify-between">
        {past.map((day) => (
          <span
            key={day}
            aria-hidden
            title={formatLongDate(day)}
            className={`size-3.5 rounded-[4px] ${habit.days.includes(day) ? "bg-ink" : "bg-selected"}`}
          />
        ))}
        {/* La pastille est petite, la zone tactile fait 44 px. */}
        <label className="-my-1 -mr-3 -ml-1 grid size-11 cursor-pointer place-items-center">
          <span className="sr-only">Fait aujourd&apos;hui : {habit.title}</span>
          <input
            type="checkbox"
            checked={habit.days.includes(today)}
            onChange={onCheck}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="pressable grid size-5 place-items-center rounded-[6px] border-[1.5px] border-now text-night peer-checked:bg-now peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus peer-checked:[&>svg]:scale-100 peer-checked:[&>svg]:opacity-100"
          >
            <CheckIcon />
          </span>
        </label>
      </span>
    </li>
  );
}
