# Miss Excellence — plateforme de concours

Plateforme complète de gestion d'un concours Miss : candidatures vérifiées par
l'organisation, votes du public avec code envoyé par e-mail, notation pondérée
par un jury indépendant et back-office d'administration.

## Les quatre espaces

| Espace | URL | Accès |
| --- | --- | --- |
| Site public & vote | `/`, `/candidates`, `/classement`, `/reglement` | Tout le monde |
| Inscription & espace candidate | `/inscription`, `/mon-espace` | Candidate connectée |
| Espace jury | `/jury` | Membre du jury connecté |
| Back-office | `/admin` | Administrateur connecté |

Parcours d'une candidature : **inscription → examen → approbation → publication
→ votes du public → notation du jury**.

- Une candidature soumise n'est jamais publiée automatiquement : seul un
  administrateur peut l'approuver ou la refuser (avec motif).
- Une candidate peut modifier ses informations à tout moment, y compris après
  publication ; seules les photos sont verrouillées après approbation.
- Un vote gratuit est limité à **1 par adresse e-mail et par 12 heures**, confirmé
  par un code à 6 chiffres envoyé par e-mail. L'ouverture des votes est contrôlée
  par l'administration.
- Des **votes payants** (packs en GNF, Orange Money / MTN MoMo / cartes via
  CinetPay) peuvent être achetés en complément, sans limite de 12 heures. Le
  crédit est automatique et idempotent après vérification du paiement.
- Le jury note chaque candidate sur des critères pondérés (note /10). La moyenne
  pondérée est calculée par la base et n'est visible que de l'administration.

## Stack

- **Next.js 15** (App Router, Server Actions, middleware)
- **React 19** + **TypeScript**
- **Tailwind CSS v4** (thème éditorial ivoire / bordeaux / or)
- **Supabase** (Postgres, Auth, Storage privé, RLS)
- **Zod** pour la validation
- **Resend** pour l'e-mail transactionnel (optionnel en développement)

## 1. Prérequis

- Node.js 20+
- Un projet Supabase (gratuit) : https://supabase.com
- (Optionnel) Un compte Resend pour l'envoi réel des codes de vote

## 2. Installation

```bash
npm install
cp .env.example .env.local
```

Renseignez ensuite `.env.local` :

| Variable | Où la trouver |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (secret, serveur uniquement) |
| `RESEND_API_KEY` | Resend → API Keys (facultatif) |
| `MAIL_FROM` | Expéditeur validé dans Resend |
| `OTP_SECRET` | Chaîne aléatoire longue, à générer vous-même |
| `CINETPAY_API_KEY` | CinetPay → Paramètres → API (clé de production) |
| `CINETPAY_SITE_ID` | CinetPay → Paramètres → API (identifiant du site) |
| `NEXT_PUBLIC_APP_URL` | URL publique du site, ex. `https://miss-excellence.vercel.app` |

Sans `RESEND_API_KEY`, les codes de vote sont écrits dans les logs du serveur et
affichés dans l'interface **uniquement en développement** (mode démo).

## 3. Base de données Supabase

Dans **Supabase → SQL Editor**, exécutez dans cet ordre :

1. `supabase/migrations/001_init.sql` — tables, rôles, RLS, triggers, vues,
   bucket de stockage privé `candidate-photos`.
2. `supabase/migrations/002_grants.sql` — droits d'accès des rôles Supabase
   (`anon`, `authenticated`, `service_role`).
3. `supabase/migrations/003_paid_votes.sql` — votes payants : colonne `source`,
   table `vote_orders`, fonction de crédit idempotente `credit_vote_order`.
4. `supabase/migrations/004_free_vote_12h.sql` — vote gratuit limité à 1 toutes
   les 12 heures.
5. `supabase/seed.sql` — critères de notation par défaut et réglages du concours
   (inscriptions ouvertes, votes fermés, classement non publié).

Le script est ré-exécutable sans danger (il n'écrase pas les données existantes).

## 4. Créer le premier administrateur

L'inscription publique ne crée que des candidates. Pour un administrateur :

1. Supabase → **Authentication → Users → Add user** (cochez la confirmation
   d'e-mail, définissez un mot de passe).
2. Récupérez l'UUID de l'utilisateur, puis dans le SQL Editor :

```sql
update public.profiles set role = 'admin' where id = '<UUID_UTILISATEUR>';
```

3. Connectez-vous sur `/connexion` : vous êtes redirigé vers `/admin`.

Les membres du jury se créent ensuite depuis **/admin/jury** (compte + mot de
passe transmis par l'organisation). Leur mot de passe peut être réinitialisé au
même endroit.

## 5. Lancer le projet

```bash
npm run dev      # développement — http://localhost:3000
npm run build    # build de production
npm run lint     # ESLint
```

## 6. Paramétrage du concours (back-office)

- **Tableau de bord** : ouvertures/fermetures des inscriptions et des votes,
  affichage public des compteurs de votes, publication du classement.
- **Candidatures** : examen des dossiers, approbation ou refus motivé, accès aux
  photos et coordonnées privées.
- **Critères** : libellé, description, pondération (1 à 10), ordre, activation.
- **Jury** : création de comptes, réinitialisation de mot de passe, suppression.
- **Résultats** : classement du public et moyenne pondérée confidentielle du jury.

## 7. Votes payants (CinetPay)

Packs proposés par défaut (modifiables dans `src/lib/payments/packs.ts`,
toujours recalculés côté serveur) :

| Pack | Prix | Prix par vote |
| --- | --- | --- |
| 1 vote | 5 000 GNF | 5 000 GNF |
| 5 votes | 20 000 GNF | 4 000 GNF |
| 10 votes | 35 000 GNF | 3 500 GNF |

Mise en service :

1. Ouvrez un compte marchand **CinetPay** (Guinée : `guinee@cinetpay.com`).
   CinetPay couvre Orange Money, MTN MoMo et les cartes Visa/Mastercard dans de
   nombreux pays d'Afrique de l'Ouest et centrale ; les moyens affichés dépendent
   du pays du payeur et des contrats activés sur votre compte.
2. Renseignez `CINETPAY_API_KEY`, `CINETPAY_SITE_ID` et `NEXT_PUBLIC_APP_URL`
   dans `.env.local` (et dans Vercel).
3. Activez **Votes payants** dans le tableau de bord `/admin` (les votes du
   public doivent aussi être ouverts).
4. Vérifiez une transaction test : le retour se fait sur `/paiement/retour`, le
   crédit est confirmé par `POST /api/paiement/notify`.

Fonctionnement :

- La commande est créée côté serveur avec un montant issu du catalogue : le
  client ne peut pas modifier le prix.
- La notification CinetPay n'est jamais crue sur parole : l'état est revérifié
  via l'API `/v2/payment/check` (statut, montant, devise).
- `credit_vote_order` est atomique et idempotente : une notification rejouée ne
  crédite pas deux fois.
- Les achats sont bloqués quand les votes sont fermés ; un paiement accepté
  juste avant la fermeture reste crédité.
- L'historique est consultable dans **Administration → Transactions**.

Cadre légal : faites valider le règlement (achat de votes, non-remboursement,
âge minimum, mentions CinetPay) et vérifiez les obligations fiscales locales
avant l'ouverture des ventes.

## 8. Sécurité

- Row Level Security activée sur toutes les tables.
- Le public ne voit que les candidates `approved` et leurs photos.
- Les données personnelles (nom complet, téléphone, adresse, date de naissance,
  motivation) sont isolées dans `candidate_details`, visibles uniquement de la
  candidate concernée et des administrateurs.
- Bucket de stockage privé : les images sont servies via des URLs signées
  (1 heure) générées côté serveur.
- Codes de vote stockés hachés (SHA-256 + `OTP_SECRET`), valables 10 minutes,
  5 tentatives maximum, délai d'une minute entre deux demandes.
- Le vote est enregistré par une fonction atomique côté base, impossible à
  contourner depuis le client.
- `SUPABASE_SERVICE_ROLE_KEY` n'est utilisé que dans les routes serveur et
  Server Actions, jamais exposé au navigateur.
- `vote_orders` n'a aucune policy RLS : la table est réservée au service role.
  Les montants et packs sont définis côté serveur uniquement.

## 9. Déploiement (Vercel)

1. Poussez le projet sur un dépôt Git, importez-le dans Vercel.
2. Ajoutez les mêmes variables d'environnement que `.env.local`.
3. Déployez. Aucune configuration supplémentaire n'est nécessaire.

En production, utilisez un `OTP_SECRET` dédié, un domaine d'expédition Resend
vérifié et vérifiez que le bucket `candidate-photos` reste **privé**.

## 10. Structure

```
src/
  app/
    (site)/              site public, inscription, espace candidate, retour paiement
    admin/               back-office (dont transactions)
    jury/                espace de notation
    api/inscription/     création de compte + dossier + photos
    api/vote/            demande et validation du code de vote
    api/paiement/        initialisation CinetPay + notification vérifiée
  components/            composants d'interface partagés
  lib/
    payments/            packs de votes et client CinetPay
    ...                  Supabase, auth, réglages, e-mail, utilitaires
supabase/
  migrations/001_init.sql
  migrations/002_grants.sql
  migrations/003_paid_votes.sql
  migrations/004_free_vote_12h.sql
  seed.sql
```
