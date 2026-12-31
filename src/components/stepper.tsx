"use client";

type Props = {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

const buttonClass =
  "pressable grid size-11 place-items-center rounded-full border border-glass-line bg-hover text-lg hover:bg-selected disabled:cursor-default disabled:text-ink-muted";

export function Stepper({ label, value, text, min, max, step, onChange }: Props) {
  const move = (direction: 1 | -1) =>
    onChange(Math.min(max, Math.max(min, value + direction * step)));

  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={value <= min}
          aria-label={`Diminuer : ${label}`}
          className={buttonClass}
        >
          −
        </button>
        <output className="w-18 text-center font-medium tabular-nums">{text}</output>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={value >= max}
          aria-label={`Augmenter : ${label}`}
          className={buttonClass}
        >
          +
        </button>
      </div>
    </div>
  );
}
