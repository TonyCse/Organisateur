type Props<T extends string> = {
  legend: string;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Choix unique présenté en pastilles. */
export function ChoiceGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <fieldset className="glass rounded-panel p-6">
      <legend className="float-left mb-4 w-full text-lg font-medium">{legend}</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="pressable flex h-11 cursor-pointer items-center rounded-control border border-glass-line px-4 text-ink-soft hover:bg-hover has-checked:bg-selected has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
