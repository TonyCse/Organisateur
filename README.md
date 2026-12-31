# organisateur

Organisateur personnel : Next.js, Prisma, PostgreSQL (Neon), Auth.js.

- **Aujourd'hui** : une phrase devient des tâches, plus l'eau, les rituels et le focus.
- **Semaine** : sept colonnes, une tâche se glisse d'un jour à l'autre (appui long au doigt, Espace puis flèches au clavier).
- **Toutes les tâches** : recherche instantanée, en retard, à venir, sans date, faites.
- **Réglages** : apparence claire ou sombre, prénom, fuseau, ambiance, image de fond, eau, export, suppression du compte.

`/` ou Ctrl+K place le curseur dans la saisie depuis n'importe quel écran.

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

## Mettre à jour

Après avoir récupéré une nouvelle version : `npm install`, puis `npm run db:deploy` si `prisma/migrations/` contient un nouveau dossier.

## Installer sur le téléphone

Ouvre l'adresse Vercel, puis « Sur l'écran d'accueil » (Safari, menu de partage) ou « Installer l'application » (Chrome). Une connexion reste nécessaire : rien n'est disponible hors ligne.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | Vérifications. Les tests utilisent un Postgres embarqué, sans réseau |
| `npm run test:e2e` | Parcours complets dans Chrome, ordinateur et téléphone. Construit l'application et utilise sa propre base en mémoire ; Chrome doit être installé |
| `npm run db:migrate -- --name nom` | Crée une migration après modification de `prisma/schema.prisma` |
| `npm run db:local` | Postgres embarqué sur le port 5439, pour travailler sans Neon |

## Où modifier quoi

- Nom affiché : `src/config/app.ts`
- Couleurs, rayons, flous, durées, courbes : `src/styles/tokens.css`
- Photos de fond par défaut : fichiers dans `public/scenes/`, à déclarer dans `src/config/scenes.ts`
- Verre liquide : courbure dans `src/lib/lens.ts`, flou et reflets dans `src/styles/tokens.css`. La courbure du fond n'existe que dans Chrome, Edge et les navigateurs Chromium ; Safari et Firefox gardent le flou, les reflets et l'ombre
- Phrase d'exemple : `src/features/tasks/example.ts`
- Durées de focus : `src/lib/focus.ts`

## Sécurité et données

- Toute lecture ou écriture passe par `src/server/dal/`, qui vérifie la session et filtre par utilisateur. ESLint refuse l'accès direct à la base ailleurs, et les tests d'intégration vérifient l'isolation entre comptes.
- L'image de fond est réduite dans le navigateur (2 Mo au plus) puis stockée dans la base, une par compte. Elle ne figure pas dans l'export.
- Supprimer son compte efface toutes ses données, sans retour possible une fois passées les six secondes d'annulation.
