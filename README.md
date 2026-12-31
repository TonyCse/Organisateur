# organisateur

Organisateur personnel : Next.js, Prisma, PostgreSQL (Neon), Auth.js.

## Prérequis

Node 24, un compte Neon, un compte GitHub, un compte Vercel.

## Installation

```bash
npm install
cp .env.example .env
```

### 1. Base Neon

Crée un projet, puis une branche `dev` pour le travail local (la branche principale sert à la production). Pour chaque branche, copie deux URL :

- `DATABASE_URL` : avec pool, l'hôte contient `-pooler` ;
- `DATABASE_URL_UNPOOLED` : directe, utilisée par les migrations.

### 2. Connexion GitHub

Crée deux applications sur <https://github.com/settings/developers>, car chacune n'accepte qu'une URL de retour :

| Usage | URL de retour |
|---|---|
| Local | `http://localhost:3000/api/auth/callback/github` |
| Production | `https://TON-DOMAINE/api/auth/callback/github` |

Reporte l'identifiant et le secret dans `AUTH_GITHUB_ID` et `AUTH_GITHUB_SECRET`. Mets dans `ALLOWED_EMAILS` une adresse **vérifiée** de ton compte GitHub, et génère `AUTH_SECRET` avec `openssl rand -base64 33`.

### 3. Démarrage

```bash
npm run db:deploy   # applique les migrations
npm run dev
```

## Déploiement Vercel

1. Importe le dépôt dans Vercel (ou lance `vercel`).
2. Ajoute les six variables de `.env.example` pour l'environnement Production, avec les URL de la branche principale de Neon et l'application GitHub de production.
3. Choisis pour les fonctions la région la plus proche de la base Neon.
4. Déploie. Les migrations s'appliquent pendant le build de production, jamais sur une préversion.

La connexion ne fonctionne pas sur les préversions, dont l'URL change à chaque fois.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | Vérifications. Les tests utilisent un Postgres embarqué, sans réseau |
| `npm run db:migrate -- --name nom` | Crée une migration après modification de `prisma/schema.prisma` |
| `npm run db:local` | Postgres embarqué sur le port 5439, pour travailler sans Neon |

## Où modifier quoi

- Nom affiché : `src/config/app.ts`
- Couleurs, rayons, flous, durées, courbes : `src/styles/tokens.css`
- Photos de fond : fichiers dans `public/scenes/`, à déclarer dans `src/config/scenes.ts`
