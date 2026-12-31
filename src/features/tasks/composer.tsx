"use client";

import { motion } from "motion/react";
import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import { useClock } from "@/components/clock";
import { AddIcon, MicIcon } from "@/components/icons";
import { useToast } from "@/components/toast";
import { formatDay, formatTime } from "@/lib/dates";
import { springs } from "@/lib/motion";
import { parseTasks } from "@/lib/parse-tasks";
import { MAX_SENTENCE, MAX_TASKS_AT_ONCE, MAX_TITLE, type NewTask } from "@/lib/tasks";
import { COMPOSER_ID } from "./composer-id";
import { useSpeech } from "./use-speech";

export type ComposerHandle = { fill: (text: string) => void };

type Props = {
  ref: Ref<ComposerHandle>;
  initialText?: string;
  onSubmit: (tasks: NewTask[], onFail: () => void) => void;
};

const newIds = () => Array.from({ length: MAX_TASKS_AT_ONCE }, () => crypto.randomUUID());

export function Composer({ ref, initialText = "", onSubmit }: Props) {
  const { instant, timezone, date: today } = useClock();
  const toast = useToast();
  const [text, setText] = useState(initialText);
  // Chaque étiquette porte déjà l'identifiant de sa future tâche : c'est lui
  // qui relie les deux positions pendant le vol.
  const [ids, setIds] = useState(newIds);
  const field = useRef<HTMLTextAreaElement>(null);
  const beforeSpeech = useRef("");

  const drafts = useMemo<NewTask[]>(
    () =>
      parseTasks(text, new Date(instant), timezone)
        .slice(0, MAX_TASKS_AT_ONCE)
        .map((task, i) => ({ ...task, title: task.title.slice(0, MAX_TITLE), id: ids[i] ?? "" })),
    [text, instant, timezone, ids],
  );

  const speech = useSpeech({
    onText: (spoken) => setText(`${beforeSpeech.current}${spoken}`.slice(0, MAX_SENTENCE)),
    onError: (message) => toast({ message, tone: "error" }),
  });

  useImperativeHandle(ref, () => ({
    fill(value) {
      setText(value);
      field.current?.focus();
    },
  }));

  // Arrivée par raccourci depuis un autre écran.
  useEffect(() => {
    if (window.location.hash !== `#${COMPOSER_ID}`) return;
    field.current?.focus();
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const submit = () => {
    if (drafts.length === 0) return;
    if (speech.listening) speech.toggle();
    const sentence = text;
    setText("");
    setIds(newIds());
    // Un échec rend la phrase, sauf si une autre est déjà commencée.
    onSubmit(drafts, () => setText((current) => current || sentence));
  };

  const summary = speech.listening
    ? "Je t'écoute"
    : drafts.length === 0
      ? "Virgule entre les tâches"
      : `${drafts.length} ${drafts.length > 1 ? "tâches détectées" : "tâche détectée"}`;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") field.current?.blur();
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <div className="max-w-2xl">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="glass rounded-panel p-2 has-[textarea:focus-visible]:border-focus"
      >
        <textarea
          ref={field}
          id={COMPOSER_ID}
          rows={1}
          value={text}
          maxLength={MAX_SENTENCE}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Dis ta journée en une phrase"
          aria-describedby="saisie-resume"
          placeholder="Dis ta journée en une phrase"
          enterKeyHint="done"
          autoComplete="off"
          className="field-sizing-content block max-h-48 w-full resize-none bg-transparent px-3 pt-3 pb-1 text-lg outline-none placeholder:text-ink-soft"
        />
        <div className="flex items-center gap-1">
          <p id="saisie-resume" aria-live="polite" className="min-w-0 flex-1 px-3 text-sm text-ink-soft">
            {summary}
          </p>
          {speech.supported && (
            <button
              type="button"
              onClick={() => {
                beforeSpeech.current = text && !/\s$/.test(text) ? `${text} ` : text;
                speech.toggle();
              }}
              aria-label="Dicter"
              aria-pressed={speech.listening}
              className="pressable grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover aria-pressed:bg-ice aria-pressed:text-night"
            >
              <MicIcon />
            </button>
          )}
          <button
            type="submit"
            aria-label="Ajouter"
            disabled={drafts.length === 0}
            className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-ink text-night disabled:cursor-default disabled:bg-selected disabled:text-ink-soft"
          >
            <AddIcon />
          </button>
        </div>
      </form>

      {drafts.length > 0 && (
        <ul aria-label="Tâches détectées" className="mt-3 grid gap-2">
          {drafts.map((draft) => (
            <motion.li
              key={draft.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springs.pop}
              className="flex origin-left flex-wrap items-center gap-1.5"
            >
              <span className="max-w-full rounded-panel border border-glass-line border-t-glass-edge bg-pill-strong px-3.5 py-1.5">
                <motion.span
                  layoutId={`title-${draft.id}`}
                  layout="position"
                  transition={springs.fly}
                  className="block font-medium wrap-anywhere"
                >
                  {draft.title}
                </motion.span>
              </span>
              <span className="rounded-full bg-pill px-3.5 py-1.5 text-ink-soft first-letter:uppercase">
                {formatDay(draft.date, today)}
              </span>
              {draft.timeMin !== null && (
                <span className="rounded-full bg-pill px-3.5 py-1.5">
                  <motion.time
                    layoutId={`time-${draft.id}`}
                    layout="position"
                    transition={springs.fly}
                    className="block tabular-nums"
                  >
                    {formatTime(draft.timeMin)}
                  </motion.time>
                </span>
              )}
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
