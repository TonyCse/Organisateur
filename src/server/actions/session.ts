"use server";

import { signIn, signOut } from "@/server/auth";

export async function signInWithGitHub() {
  await signIn("github", { redirectTo: "/" });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/connexion" });
}
