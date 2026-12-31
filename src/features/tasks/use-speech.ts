"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// L'API n'est pas décrite par les types DOM de TypeScript.
type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const getConstructor = () => {
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const subscribe = () => () => {};

type Options = { onText: (text: string) => void; onError: (message: string) => void };

/** Dictée du navigateur. `supported` est faux côté serveur et sans l'API. */
export function useSpeech({ onText, onError }: Options) {
  const supported = useSyncExternalStore(subscribe, () => !!getConstructor(), () => false);
  const [listening, setListening] = useState(false);
  const current = useRef<Recognition | null>(null);

  useEffect(() => () => current.current?.abort(), []);

  const toggle = () => {
    if (current.current) return current.current.stop();
    const Constructor = getConstructor();
    if (!Constructor) return;

    const recognition = new Constructor();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    recognition.onresult = ({ results }) =>
      onText(Array.from(results, (result) => result[0]?.transcript ?? "").join(""));
    recognition.onerror = ({ error }) => {
      if (error === "aborted" || error === "no-speech") return;
      onError(
        error === "not-allowed"
          ? "Le micro est bloqué. Autorise-le dans les réglages du navigateur."
          : "La dictée a échoué. Réessaie.",
      );
    };
    recognition.onend = () => {
      current.current = null;
      setListening(false);
    };
    current.current = recognition;
    setListening(true);
    recognition.start();
  };

  return { supported, listening, toggle };
}
