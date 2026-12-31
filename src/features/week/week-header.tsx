import Link from "next/link";
import { NextIcon, PreviousIcon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { addDays, formatWeek, type CivilDate } from "@/lib/dates";

type Props = { start: CivilDate; current: CivilDate };

const buttonClass =
  "pressable grid h-11 min-w-11 place-items-center rounded-full border border-glass-line bg-pill px-2 font-medium hover:bg-pill-strong";

export function WeekHeader({ start, current }: Props) {
  const link = (date: CivilDate) => (date === current ? "/semaine" : `/semaine?debut=${date}`);

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <PageTitle>Semaine</PageTitle>
      <nav aria-label="Changer de semaine" className="flex items-center gap-2">
        {start !== current && (
          <Link href="/semaine" className={`${buttonClass} px-4`}>
            Cette semaine
          </Link>
        )}
        <Link
          href={link(addDays(start, -7))}
          aria-label="Semaine précédente"
          className={buttonClass}
        >
          <PreviousIcon />
        </Link>
        <p aria-live="polite" className="min-w-44 text-center font-medium">
          {formatWeek(start)}
        </p>
        <Link href={link(addDays(start, 7))} aria-label="Semaine suivante" className={buttonClass}>
          <NextIcon />
        </Link>
      </nav>
    </header>
  );
}
