"use client";

import { useSyncExternalStore } from "react";

const KEY = "focus-plein-ecran";
const listeners = new Set<() => void>();

const read = () => sessionStorage.getItem(KEY) === "1";
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setImmersive(value: boolean): void {
  if (value) sessionStorage.setItem(KEY, "1");
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

/** Plein écran ou réduit : propre à l'onglet, conservé au rechargement. */
export const useImmersive = () => useSyncExternalStore(subscribe, read, () => false);
