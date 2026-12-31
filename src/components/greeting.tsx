"use client";

import { useLocalNow } from "@/components/clock";
import { formatLongDate, greeting } from "@/lib/dates";

export function Greeting({ firstName }: { firstName: string }) {
  const { date, minutes } = useLocalNow();
  const hello = greeting(minutes);

  return (
    <header className="animate-enter">
      <p className="mb-3 font-medium text-ink-soft tabular-nums">
        <time dateTime={date}>{formatLongDate(date)}</time>
      </p>
      <h1 className="text-display font-extralight wrap-anywhere">
        {firstName ? `${hello}, ${firstName}` : hello}
      </h1>
    </header>
  );
}
