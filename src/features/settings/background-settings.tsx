"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { useSave } from "@/hooks/use-save";
import { forgetBackground, setBackgroundHidden } from "@/server/actions/background";
import { prepareImage } from "./prepare-image";

const buttonClass =
  "pressable flex h-11 cursor-pointer items-center rounded-control border border-glass-line px-4 hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus";

export function BackgroundSettings({ active }: { active: boolean }) {
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const save = useSave();
  const busy = sending || refreshing;

  const send = async (file: File) => {
    setSending(true);
    try {
      const prepared = await prepareImage(file).catch(() => null);
      if (!prepared) {
        toast({ message: "Image illisible. Essaie un JPEG ou un PNG.", tone: "error" });
        return;
      }
      const response = await fetch(`/api/fond?voile=${prepared.veil}`, {
        method: "PUT",
        body: prepared.blob,
      }).catch(() => null);
      if (response?.ok) startRefresh(() => router.refresh());
      else toast({ message: "Envoi impossible. Réessaie.", tone: "error" });
    } finally {
      setSending(false);
    }
  };

  const remove = () => {
    save(
      () => {},
      () => setBackgroundHidden(true),
    );
    toast({
      message: "Image retirée",
      action: {
        label: "Annuler",
        run: () =>
          save(
            () => {},
            () => setBackgroundHidden(false),
          ),
      },
      onExpire: () =>
        save(
          () => {},
          () => forgetBackground(),
        ),
    });
  };

  return (
    <section aria-labelledby="reglage-fond" className="glass grid gap-4 rounded-panel p-6">
      <h2 id="reglage-fond" className="text-lg font-medium">
        Image de fond
      </h2>
      <p className="text-ink-soft">
        {active
          ? "Ton image remplace le paysage. Elle est assombrie juste assez pour lire les textes."
          : "Remplace le paysage par une image à toi."}
      </p>
      <div className="flex flex-wrap gap-2">
        <label className={`${buttonClass} ${busy ? "pointer-events-none text-ink-muted" : ""}`}>
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const [file] = event.target.files ?? [];
              // Vidé pour pouvoir reprendre le même fichier.
              event.target.value = "";
              if (file) void send(file);
            }}
          />
          {busy ? "Envoi en cours" : active ? "Changer d'image" : "Choisir une image"}
        </label>
        <span role="status" className="sr-only">
          {busy && "Envoi en cours"}
        </span>
        {active && (
          <button type="button" onClick={remove} disabled={busy} className={buttonClass}>
            Retirer
          </button>
        )}
      </div>
    </section>
  );
}
