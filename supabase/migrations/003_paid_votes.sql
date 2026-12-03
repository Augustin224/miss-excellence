-- =============================================================================
-- Votes payants — commandes, crédit atomique des votes (CinetPay / GNF)
-- À exécuter dans Supabase → SQL Editor après 001 et 002.
-- =============================================================================

-- 1. Distingue les votes gratuits (e-mail vérifié) des votes achetés.
alter table public.votes
  add column if not exists source text not null default 'free'
  check (source in ('free', 'paid'));

create index if not exists votes_source_idx on public.votes (source);

-- 2. La limite « 1 vote / 24 h / e-mail » ne concerne que les votes gratuits.
create or replace function public.cast_vote(p_email text, p_candidate_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_open boolean;
  v_recent int;
begin
  select coalesce((value #>> '{}')::boolean, false) into v_open
  from public.settings where key = 'voting_open';

  if not coalesce(v_open, false) then
    return 'closed';
  end if;

  if not exists (
    select 1 from public.candidates where id = p_candidate_id and status = 'approved'
  ) then
    return 'not_found';
  end if;

  if p_email is null or length(trim(p_email)) < 5 then
    return 'invalid_email';
  end if;

  select count(*) into v_recent
  from public.votes
  where voter_email = lower(trim(p_email))
    and source = 'free'
    and created_at > now() - interval '24 hours';

  if v_recent > 0 then
    return 'already_voted';
  end if;

  insert into public.votes (candidate_id, voter_email, source)
  values (p_candidate_id, lower(trim(p_email)), 'free');

  return 'ok';
end;
$$;

revoke all on function public.cast_vote(text, uuid) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid) to service_role;

-- 3. Commandes de votes payants.
create table if not exists public.vote_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  email text not null,
  votes int not null check (votes between 1 and 1000),
  amount int not null check (amount > 0),
  currency text not null default 'GNF',
  provider text not null default 'cinetpay',
  provider_ref text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists vote_orders_candidate_idx on public.vote_orders (candidate_id);
create index if not exists vote_orders_status_idx on public.vote_orders (status, created_at desc);

alter table public.vote_orders enable row level security;
-- Aucune policy : table réservée au service role (comme vote_codes).

-- 4. Crédit idempotent : la notification et le retour de paiement peuvent arriver
--    plusieurs fois, les votes ne doivent être ajoutés qu'une seule fois.
create or replace function public.credit_vote_order(
  p_reference text,
  p_provider_ref text,
  p_amount int
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_order public.vote_orders;
begin
  select * into v_order
  from public.vote_orders
  where reference = p_reference
  for update;

  if not found then
    return 'not_found';
  end if;

  if v_order.status = 'paid' then
    return 'already_paid';
  end if;

  if p_amount <> v_order.amount then
    return 'amount_mismatch';
  end if;

  if not exists (
    select 1 from public.candidates
    where id = v_order.candidate_id and status = 'approved'
  ) then
    return 'candidate_unavailable';
  end if;

  insert into public.votes (candidate_id, voter_email, source)
  select v_order.candidate_id, v_order.email, 'paid'
  from generate_series(1, v_order.votes);

  update public.vote_orders
  set status = 'paid', paid_at = now(), provider_ref = p_provider_ref
  where id = v_order.id;

  return 'ok';
end;
$$;

revoke all on function public.credit_vote_order(text, text, int) from public, anon, authenticated;
grant execute on function public.credit_vote_order(text, text, int) to service_role;

-- 5. Droits (les default privileges de 002 accordent tout à anon/authenticated).
revoke all on public.vote_orders from anon, authenticated;
grant all on public.vote_orders to service_role;

-- 6. Réglage : activer l'achat de votes depuis l'administration.
insert into public.settings (key, value)
values ('paid_voting_open', 'false'::jsonb)
on conflict (key) do nothing;
