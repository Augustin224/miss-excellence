-- =============================================================================
-- Sécurisation des votes payants et des likes
-- À exécuter dans Supabase → SQL Editor après 001, 002 et 003.
-- =============================================================================

-- Un identifiant de transaction ne peut être utilisé qu'une seule fois,
-- quel que soit le moyen de paiement et même si la commande a été rejetée.
create unique index if not exists vote_orders_transaction_unique
  on public.vote_orders (upper(provider_ref))
  where provider_ref is not null;

-- Un navigateur ne peut liker une candidate qu'une seule fois.
create unique index if not exists votes_like_unique
  on public.votes (candidate_id, voter_email)
  where voter_email like 'like:%';
