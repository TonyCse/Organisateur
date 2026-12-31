"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { RollingText } from "@/components/rolling-text";
import { useToast } from "@/components/toast";
import { save } from "@/lib/save";
import { addGlasses, describeProgress, formatVolume, type Glasses } from "@/lib/water";
import { addWater } from "@/server/actions/water";
import { Glass } from "./glass";

type Props = { amountCl: number; goalCl: number; glassCl: number };

const steps = [1, 2, 3] as const;

const buttonClass =
  "pressable grid size-11 shrink-0 place-items-center rounded-full border border-glass-line border-t-glass-edge bg-selected font-medium hover:bg-pill-strong disabled:cursor-default disabled:text-ink-muted disabled:hover:bg-selected";

export function WaterWidget({ amountCl: saved, goalCl, glassCl }: Props) {
  const [amount, change] = useOptimistic(saved, (current, glasses: Glasses) =>
    addGlasses(current, glasses, glassCl),
  );
  const [, startTransition] = useTransition();
  const toast = useToast();

  const add = (glasses: Glasses) =>
    startTransition(async () => {
      change(glasses);
      const result = await save(addWater(glasses));
      if (!result.ok) toast({ message: result.error, tone: "error" });
    });

  return (
    <section
      aria-labelledby="eau-titre"
      className="glass relative grid w-full grid-cols-[var(--glass-column)_minmax(0,1fr)] gap-3 rounded-panel p-4 max-lg:mt-22 sm:gap-4 sm:p-5"
    >
      {/* Le verre pose sur le bas de la carte et dépasse par le haut. */}
      <div className="relative">
        <div className="pointer-events-none absolute -bottom-4 left-1/2 w-(--glass-width) -translate-x-1/2">
          <Glass level={amount / goalCl} />
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="eau-titre" className="text-lg font-medium">
            Eau
          </h2>
          <Link
            href="/reglages#eau"
            aria-label="Modifier l'objectif et la taille du verre"
            className="-my-3 -mr-2 grid h-11 place-items-center rounded-control px-2 text-ink-soft hover:text-ink"
          >
            Modifier
          </Link>
        </div>
        <div role="status">
          <p className="text-5xl font-extralight tracking-tight">
            <RollingText text={formatVolume(amount)} value={amount} />
          </p>
          <p className="mt-1 text-ink-soft">sur {formatVolume(goalCl)}</p>
          <p className="text-ink-soft">{describeProgress(amount, goalCl, glassCl)}</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1 sm:gap-2">
          {steps.map((glasses) => (
            <button
              key={glasses}
              type="button"
              onClick={() => add(glasses)}
              aria-label={`Ajouter ${glasses} ${glasses > 1 ? "verres" : "verre"}`}
              className={buttonClass}
            >
              +{glasses}
            </button>
          ))}
          <button
            type="button"
            onClick={() => add(-1)}
            disabled={amount === 0}
            aria-label="Retirer 1 verre"
            className={buttonClass}
          >
            −
          </button>
          <span className="text-sm whitespace-nowrap text-ink-soft">
            1 verre = {formatVolume(glassCl)}
          </span>
        </div>
      </div>
    </section>
  );
}
