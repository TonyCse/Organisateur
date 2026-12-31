"use server";

import { redirect } from "next/navigation";
import { deleteAccount } from "@/server/dal/account";
import { signIn, signOut } from "@/server/auth";
import type { ActionResult } from "./result";

export async function signInWithGitHub() {
  await signIn("github", { redirectTo: "/" });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/connexion" });
}

export async function deleteMyAccount(): Promise<ActionResult> {
  try {
    await deleteAccount();
  } catch (error) {
    console.error("Suppression du compte", error);
    return { ok: false, error: "Suppression impossible. Réessaie." };
  }
  // Les sessions sont parties avec le compte : le cookie restant n'ouvre plus rien.
  redirect("/connexion");
}
