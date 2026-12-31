import type { ReactNode } from "react";

const RADIUS = 96;
const LENGTH = 2 * Math.PI * RADIUS;

type Props = {
  /** Part écoulée, de 0 à 1. Absente : l'anneau est au repos. */
  progress?: number;
  children: ReactNode;
};

/** Doré réservé à une session en cours : c'est le moment présent. */
export function Ring({ progress, children }: Props) {
  const running = progress !== undefined;
  return (
    <div className="relative grid aspect-square w-full place-items-center">
      <svg viewBox="0 0 200 200" aria-hidden className="absolute inset-0 size-full -rotate-90 overflow-visible">
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          strokeWidth="1.5"
          className={running ? "stroke-selected" : "stroke-ink-soft"}
        />
        {running && (
          <>
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={LENGTH}
              strokeDashoffset={LENGTH * (1 - progress)}
              className="stroke-now"
            />
            <g transform={`rotate(${progress * 360} 100 100)`}>
              <circle cx={100 + RADIUS} cy="100" r="7" className="fill-now opacity-25" />
              <circle cx={100 + RADIUS} cy="100" r="3.2" className="fill-ink" />
            </g>
          </>
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
