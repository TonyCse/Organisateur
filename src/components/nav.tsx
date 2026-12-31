"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { SettingsIcon, TasksIcon, TodayIcon, WeekIcon } from "@/components/icons";
import { app } from "@/config/app";

const items = [
  { href: "/", label: "Aujourd'hui", short: "Aujourd'hui", Icon: TodayIcon },
  { href: "/semaine", label: "Semaine", short: "Semaine", Icon: WeekIcon },
  { href: "/taches", label: "Toutes les tâches", short: "Tâches", Icon: TasksIcon },
  { href: "/reglages", label: "Réglages", short: "Réglages", Icon: SettingsIcon },
] as const;

/** Barre latérale sur ordinateur, barre flottante en bas sur mobile. */
export function Nav() {
  const pathname = usePathname();
  const active = items.findIndex(({ href }) => href === pathname);

  return (
    <nav
      aria-label="Navigation principale"
      className="glass fixed inset-x-3 max-md:[--color-glass:var(--color-pill)] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 rounded-panel p-1.5 md:inset-x-auto md:inset-y-4 md:left-4 md:w-60 md:p-4"
    >
      <p className="mb-8 hidden px-3 pt-2 text-lg font-medium tracking-tight md:block">
        {app.name}
      </p>
      <ul
        className="relative grid grid-cols-4 md:grid-cols-1"
        style={{ "--index": active } as CSSProperties}
      >
        {active >= 0 && (
          <li
            aria-hidden
            className="absolute top-0 left-0 h-full w-1/4 translate-x-[calc(var(--index)*100%)] rounded-card bg-selected transition-transform duration-(--duration-move) ease-spring md:h-(--nav-item) md:w-full md:translate-x-0 md:translate-y-[calc(var(--index)*100%)] md:rounded-control"
          />
        )}
        {items.map(({ href, label, short, Icon }, index) => (
          <li key={href} className="relative">
            <Link
              href={href}
              aria-label={label}
              aria-current={index === active ? "page" : undefined}
              className="pressable flex h-14 flex-col items-center justify-center gap-1 rounded-card text-xs font-medium text-ink-soft hover:text-ink aria-[current=page]:text-ink md:h-(--nav-item) md:flex-row md:justify-start md:gap-3 md:rounded-control md:px-3 md:text-base"
            >
              <Icon />
              <span className="md:hidden">{short}</span>
              <span className="hidden md:inline">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
