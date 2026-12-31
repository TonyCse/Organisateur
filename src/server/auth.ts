import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { env } from "@/config/env";
import { isAllowed, pickEmail, type GitHubEmail } from "@/lib/emails";
import { db } from "@/server/db";

const GITHUB_API = "https://api.github.com";

async function githubGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${GITHUB_API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "authjs" },
  });
  if (!res.ok) throw new Error(`GitHub a répondu ${res.status}`);
  return res.json() as Promise<T>;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Le client généré par Prisma 7 est compatible, mais son type diffère de
  // celui de @prisma/client attendu par l'adaptateur.
  adapter: PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]),
  session: { strategy: "database" },
  pages: { signIn: "/connexion", error: "/connexion" },
  providers: [
    GitHub({
      clientId: env.AUTH_GITHUB_ID,
      clientSecret: env.AUTH_GITHUB_SECRET,
      userinfo: {
        url: `${GITHUB_API}/user`,
        async request({ tokens }: { tokens: { access_token?: string } }) {
          const token = tokens.access_token ?? "";
          const [profile, emails] = await Promise.all([
            githubGet<Record<string, unknown>>("/user", token),
            githubGet<GitHubEmail[]>("/user/emails", token),
          ]);
          return { ...profile, email: pickEmail(emails, env.ALLOWED_EMAILS) };
        },
      },
    }),
  ],
  callbacks: {
    signIn: ({ profile }) => isAllowed(profile?.email, env.ALLOWED_EMAILS),
  },
  events: {
    // L'adresse GitHub a pu changer depuis la première connexion.
    async signIn({ user, profile }) {
      const email = profile?.email;
      if (user.id && email && email !== user.email) {
        await db.user.update({ where: { id: user.id }, data: { email } });
      }
    },
  },
});
