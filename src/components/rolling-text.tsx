"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { springs } from "@/lib/motion";

type Props = {
  text: string;
  /** Donne le sens du défilement. */
  value: number;
};

/** Texte dont seuls les caractères modifiés défilent, vers le haut quand la valeur monte. */
export function RollingText({ text, value }: Props) {
  const [seen, setSeen] = useState({ value, direction: 1 });
  if (seen.value !== value) setSeen({ value, direction: value > seen.value ? 1 : -1 });
  const { direction } = seen;

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex whitespace-pre tabular-nums">
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          {[...text].map((character, index) => (
            <motion.span
              // Une position garde sa clé tant que son caractère ne change pas.
              key={`${index}-${character}`}
              custom={direction}
              variants={{
                enter: (way: number) => ({ opacity: 0, y: `${way * 60}%` }),
                rest: { opacity: 1, y: 0 },
                leave: (way: number) => ({ opacity: 0, y: `${way * -60}%` }),
              }}
              initial="enter"
              animate="rest"
              exit="leave"
              transition={springs.move}
              className="inline-block"
            >
              {character}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </>
  );
}
