import { expect, it } from "vitest";
import { isAllowed, pickEmail } from "@/lib/emails";

const allowed = ["moi@exemple.fr"];

it("ignore une adresse autorisée mais non vérifiée", () => {
  const emails = [
    { email: "moi@exemple.fr", primary: true, verified: false },
    { email: "autre@exemple.fr", primary: false, verified: true },
  ];
  expect(isAllowed(pickEmail(emails, allowed), allowed)).toBe(false);
});

it("retient l'adresse autorisée même si elle n'est pas principale", () => {
  const emails = [
    { email: "autre@exemple.fr", primary: true, verified: true },
    { email: "Moi@Exemple.fr", primary: false, verified: true },
  ];
  expect(pickEmail(emails, allowed)).toBe("moi@exemple.fr");
});

it("refuse une adresse absente", () => {
  expect(isAllowed(null, allowed)).toBe(false);
  expect(isAllowed(undefined, allowed)).toBe(false);
});
