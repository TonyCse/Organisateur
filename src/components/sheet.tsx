"use client";

import { useEffect, useId, useRef, type ReactNode, type Ref } from "react";
import { CloseIcon } from "@/components/icons";
import { useToastHost } from "@/components/toast";

type Props = {
  ref?: Ref<HTMLDialogElement>;
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** Panneau modal : centré sur ordinateur, depuis le bas sur mobile. */
export function Sheet({ ref, title, open, onClose, children }: Props) {
  const own = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = own.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  useToastHost(own, open);

  return (
    <dialog
      ref={(element) => {
        own.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // Le fond du dialogue est la seule zone qui n'est pas un enfant.
        if (event.target === event.currentTarget) onClose();
      }}
      className="sheet m-auto w-full max-w-lg rounded-panel border border-glass-line border-t-glass-edge bg-night text-ink max-md:mb-0 max-md:max-w-none max-md:rounded-b-none"
    >
      <div className="grid gap-5 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-3xl font-extralight tracking-tight">
            {title}
          </h2>
          {/* Premier élément focalisable : le clavier du téléphone reste fermé. */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="pressable -mr-2 grid size-11 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-hover"
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
