import { z } from "zod";

/** Verres ajoutés ou retirés en un geste. La taille du verre est lue côté serveur. */
export const glassesSchema = z.union([z.literal(-1), z.literal(1), z.literal(2), z.literal(3)]);
export type Glasses = z.infer<typeof glassesSchema>;

/** Au-delà, il s'agit d'une erreur de saisie. */
export const MAX_DAY_CL = 2000;

export const goalLimits = { min: 50, max: 500, step: 25 } as const;
export const glassLimits = { min: 5, max: 100, step: 5 } as const;

export function addGlasses(amountCl: number, glasses: number, glassCl: number): number {
  return Math.min(MAX_DAY_CL, Math.max(0, amountCl + glasses * glassCl));
}

/** 50 → « 50 cl », 125 → « 1,25 L » */
export function formatVolume(cl: number): string {
  if (cl < 100) return `${cl} cl`;
  return `${(cl / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} L`;
}

/** « 2 verres sur 8 », puis « Objectif atteint » */
export function describeProgress(amountCl: number, goalCl: number, glassCl: number): string {
  if (amountCl >= goalCl) return "Objectif atteint";
  const drunk = Math.floor(amountCl / glassCl);
  return `${drunk} ${drunk > 1 ? "verres" : "verre"} sur ${Math.ceil(goalCl / glassCl)}`;
}
