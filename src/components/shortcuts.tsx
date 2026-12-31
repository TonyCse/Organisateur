"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { COMPOSER_ID } from "@/features/tasks/composer-id";

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches("input:not([type=checkbox], [type=radio]), textarea, select, [contenteditable]");

/** « / » ou Ctrl/Cmd + K : place le curseur dans la barre de saisie. */
export function Shortcuts() {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const combo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !event.ctrlKey && !event.metaKey && !isTyping(event.target);
      if (!combo && !slash) return;
      if (document.querySelector("dialog[open], [aria-modal=true]")) return;

      event.preventDefault();
      const composer = document.getElementById(COMPOSER_ID);
      if (composer) composer.focus();
      else router.push(`/#${COMPOSER_ID}`);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
