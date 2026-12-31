"use client";

import { useEffect, useState, type RefObject } from "react";

/** Vrai quand le contenu est plus haut que son cadre. */
export function useOverflows(box: RefObject<HTMLElement | null>): boolean {
  const [overflows, setOverflows] = useState(false);

  // À chaque rendu : la liste peut apparaître, disparaître ou changer de contenu.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setOverflows(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  });

  return overflows;
}
