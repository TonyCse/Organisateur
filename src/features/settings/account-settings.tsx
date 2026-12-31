"use client";

import { useState } from "react";
import { Sheet } from "@/components/sheet";
import { useToast } from "@/components/toast";
import { useSave } from "@/hooks/use-save";
import { deleteMyAccount, signOutUser } from "@/server/actions/session";

const buttonClass =
  "pressable flex h-11 items-center rounded-control border border-glass-line px-4 hover:bg-hover";

export function AccountSettings() {
  const [confirming, setConfirming] = useState(false);
  const toast = useToast();
  const save = useSave();

  const remove = () => {
    setConfirming(false);
    // Rien n'est effacé avant la fin du message : fermer l'onglet annule aussi.
    toast({
      message: "Suppression du compte",
      action: { label: "Annuler", run: () => {} },
      onExpire: () => save(() => {}, deleteMyAccount),
    });
  };

  return (
    <section aria-labelledby="reglage-compte" className="glass grid gap-4 rounded-panel p-6">
      <h2 id="reglage-compte" className="text-lg font-medium">
        Compte
      </h2>
      <div className="flex flex-wrap gap-2">
        <a href="/api/export" download className={buttonClass}>
          Exporter mes données
        </a>
        <form action={signOutUser}>
          <button type="submit" className={buttonClass}>
            Se déconnecter
          </button>
        </form>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-haspopup="dialog"
          className={`${buttonClass} text-alert`}
        >
          Supprimer mon compte
        </button>
      </div>

      <Sheet
        title="Supprimer le compte"
        open={confirming}
        onClose={() => setConfirming(false)}
      >
        <p className="text-ink-soft">
          Tâches, rituels, eau, focus, réglages et image de fond seront effacés. Tu as six secondes
          pour annuler, puis c&apos;est définitif.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="pressable h-12 rounded-control px-4 font-medium text-ink-soft hover:bg-hover"
          >
            Garder mon compte
          </button>
          <button
            type="button"
            onClick={remove}
            className="pressable h-12 rounded-control bg-alert px-5 font-semibold text-night"
          >
            Tout supprimer
          </button>
        </div>
      </Sheet>
    </section>
  );
}
