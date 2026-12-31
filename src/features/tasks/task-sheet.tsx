"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { CloseIcon } from "@/components/icons";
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

  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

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
    <dialog
      ref={dialog}
      aria-labelledby="fiche-titre"
      onClose={onClose}
      onClick={(event) => {
        // Le fond du dialogue est la seule zone qui n'est pas un enfant.
        if (event.target === event.currentTarget) onClose();
      }}
      className="sheet m-auto w-full max-w-lg rounded-panel border border-glass-line border-t-glass-edge bg-night text-ink max-md:mb-0 max-md:max-w-none max-md:rounded-b-none"
    >
      {task && (
        <form
          key={task.id}
          onSubmit={save}
          className="grid gap-5 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="fiche-titre" className="text-3xl font-extralight tracking-tight">
              Modifier la tâche
            </h2>
            {/* Premier élément focalisable : le clavier du téléphone reste fermé. */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="pressable -mr-2 grid size-11 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-hover"
            >
              <CloseIcon />
            </button>
          </div>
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
    </dialog>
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
