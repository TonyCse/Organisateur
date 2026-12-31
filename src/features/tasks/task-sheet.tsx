"use client";

import { useRef, type FormEvent } from "react";
import { Sheet } from "@/components/sheet";
import { formatTime } from "@/lib/dates";
import { MAX_TITLE, type Task } from "@/lib/tasks";

type Props = {
  /** Conservée pendant la fermeture, le temps de l'animation. */
  task: Task | null;
  open: boolean;
  onClose: () => void;
  onSave: (task: Task, patch: Pick<Task, "title" | "date" | "timeMin">) => void;
  onDelete: (task: Task) => void;
};

const fieldClass =
  "h-12 w-full min-w-0 rounded-control border border-glass-line bg-hover px-4 text-base";

export function TaskSheet({ task, open, onClose, onSave, onDelete }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task) return;
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title")).trim();
    if (!title) return;
    const [hours, minutes] = String(data.get("time")).split(":").map(Number);
    const patch = {
      title,
      date: String(data.get("date")) || null,
      timeMin: hours !== undefined && minutes !== undefined ? hours * 60 + minutes : null,
    };
    onClose();
    const changed =
      patch.title !== task.title || patch.date !== task.date || patch.timeMin !== task.timeMin;
    if (changed) onSave(task, patch);
  };

  return (
    <Sheet ref={dialog} title="Modifier la tâche" open={open} onClose={onClose}>
      {task && (
        <form key={task.id} onSubmit={save} className="grid gap-5">
          <label className="grid gap-2">
            <span className="font-medium text-ink-soft">Intitulé</span>
            <input
              name="title"
              required
              pattern=".*\S.*"
              title="Écris un intitulé"
              maxLength={MAX_TITLE}
              defaultValue={task.title}
              autoComplete="off"
              className={fieldClass}
            />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <ClearableField label="Jour" name="date" type="date" value={task.date ?? ""} />
            <ClearableField
              label="Heure"
              name="time"
              type="time"
              value={task.timeMin === null ? "" : formatTime(task.timeMin)}
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                // Fermeture immédiate : tant que la fiche est modale, le reste
                // de la page ne peut pas recevoir le focus.
                dialog.current?.close();
                onDelete(task);
              }}
              className="pressable -ml-4 h-12 rounded-control px-4 font-medium text-alert hover:bg-hover"
            >
              Supprimer
            </button>
            <button
              type="submit"
              className="pressable h-12 rounded-control bg-ink px-5 font-semibold text-night"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}

type FieldProps = { label: string; name: string; type: "date" | "time"; value: string };

/** Safari sur iPhone n'offre pas toujours de quoi vider ces champs. */
function ClearableField({ label, name, type, value }: FieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={`fiche-${name}`} className="font-medium text-ink-soft">
          {label}
        </label>
        <button
          type="button"
          onClick={() => {
            if (input.current) input.current.value = "";
          }}
          aria-label={`Effacer : ${label}`}
          className="-my-3 -mr-3 h-11 rounded-control px-3 text-ice"
        >
          Effacer
        </button>
      </div>
      <input
        ref={input}
        id={`fiche-${name}`}
        name={name}
        type={type}
        defaultValue={value}
        max={type === "date" ? "9999-12-31" : undefined}
        className={`${fieldClass} appearance-none`}
      />
    </div>
  );
}
