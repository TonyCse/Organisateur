import type { Task } from "@/lib/tasks";

type Props = { task: Task; onToggle: () => void; className: string };

export function TaskCheck({ task, onToggle, className }: Props) {
  return (
    <label className={`grid cursor-pointer place-items-center ${className}`}>
      <span className="sr-only">Fait : {task.title}</span>
      <input type="checkbox" checked={task.doneOn !== null} onChange={onToggle} className="peer sr-only" />
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="pressable group size-6 rounded-full border-[1.5px] border-ink-muted text-night peer-checked:border-ice peer-checked:bg-ice peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus peer-checked:[&>path]:scale-100 peer-checked:[&>path]:opacity-100"
      >
        <path
          d="m7 12.5 3.5 3.5L17 9"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="origin-center scale-50 opacity-0 transition-[scale,opacity] duration-(--duration-press) ease-spring"
        />
      </svg>
    </label>
  );
}
