-- =============================================================================
-- Plateforme de gestion de concours Miss — schéma initial
-- À exécuter dans Supabase → SQL Editor (une seule fois).
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Profils (rôles : candidate / jury / admin)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'candidate' check (role in ('candidate', 'jury', 'admin')),
  full_name text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Crée automatiquement un profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (new.id, 'candidate', coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Empêche un utilisateur de changer son propre rôle
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Modification du rôle non autorisée';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

drop policy if exists "profils : lecture du sien ou admin" on public.profiles;
create policy "profils : lecture du sien ou admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profils : mise à jour du sien" on public.profiles;
create policy "profils : mise à jour du sien" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "profils : admin tout" on public.profiles;
create policy "profils : admin tout" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. Candidates (données publiques) + dossiers privés
-- -----------------------------------------------------------------------------
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  slug text not null unique,
  display_name text not null,
  city text not null default '',
  age int check (age between 18 and 99),
  bio text not null default '',
  height_cm int check (height_cm between 120 and 250),
  status text not null default 'submitted' check (status in ('draft', 'submitted', 'approved', 'rejected')),
  rejection_reason text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.candidates enable row level security;

create or replace function public.guard_candidate_update() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  new.updated_at := now();

  if auth.uid() is not null and not public.is_admin() then
    if old.status = 'approved' then
      raise exception 'Candidature publiée : contactez l''administration pour toute modification';
    end if;

    if new.status is distinct from old.status then
      if not (
        (old.status = 'draft' and new.status = 'submitted')
        or (old.status = 'rejected' and new.status = 'submitted')
      ) then
        raise exception 'Transition de statut non autorisée';
      end if;
      new.rejection_reason := null;
      new.approved_at := null;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists candidates_guard_update on public.candidates;
create trigger candidates_guard_update
  before update on public.candidates
  for each row execute function public.guard_candidate_update();

drop policy if exists "candidates : profil publié" on public.candidates;
create policy "candidates : profil publié" on public.candidates
  for select using (status = 'approved');

drop policy if exists "candidates : le sien" on public.candidates;
create policy "candidates : le sien" on public.candidates
  for select using (user_id = auth.uid());

drop policy if exists "candidates : insertion du sien" on public.candidates;
create policy "candidates : insertion du sien" on public.candidates
  for insert with check (user_id = auth.uid());

drop policy if exists "candidates : mise à jour du sien" on public.candidates;
create policy "candidates : mise à jour du sien" on public.candidates
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "candidates : admin tout" on public.candidates;
create policy "candidates : admin tout" on public.candidates
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.candidate_details (
  candidate_id uuid primary key references public.candidates(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  phone text not null,
  birth_date date not null,
  address text not null default '',
  instagram text not null default '',
  motivation text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.candidate_details enable row level security;

drop policy if exists "dossiers : le sien" on public.candidate_details;
create policy "dossiers : le sien" on public.candidate_details
  for all using (
    exists (select 1 from public.candidates c where c.id = candidate_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.candidates c where c.id = candidate_id and c.user_id = auth.uid())
  );

drop policy if exists "dossiers : admin tout" on public.candidate_details;
create policy "dossiers : admin tout" on public.candidate_details
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.candidate_photos (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  storage_path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.candidate_photos enable row level security;

drop policy if exists "photos : candidate publiée" on public.candidate_photos;
create policy "photos : candidate publiée" on public.candidate_photos
  for select using (
    exists (select 1 from public.candidates c where c.id = candidate_id and c.status = 'approved')
  );

drop policy if exists "photos : les siennes" on public.candidate_photos;
create policy "photos : les siennes" on public.candidate_photos
  for all using (
    exists (select 1 from public.candidates c where c.id = candidate_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.candidates c where c.id = candidate_id and c.user_id = auth.uid())
  );

drop policy if exists "photos : admin tout" on public.candidate_photos;
create policy "photos : admin tout" on public.candidate_photos
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. Votes du public (1 vote / 24 h / e-mail vérifié)
-- -----------------------------------------------------------------------------
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  voter_email text not null,
  created_at timestamptz not null default now()
);

create index if not exists votes_candidate_idx on public.votes (candidate_id);
create index if not exists votes_email_time_idx on public.votes (voter_email, created_at desc);

alter table public.votes enable row level security;

drop policy if exists "votes : lecture admin" on public.votes;
create policy "votes : lecture admin" on public.votes
  for select using (public.is_admin());

create table if not exists public.vote_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists vote_codes_email_idx on public.vote_codes (email, created_at desc);

alter table public.vote_codes enable row level security;
-- Aucune policy : table réservée au service role.

-- Comptage public des votes (sans exposer les e-mails)
create or replace view public.candidate_vote_totals as
  select c.id as candidate_id, count(v.id)::int as vote_count
  from public.candidates c
  left join public.votes v on v.candidate_id = c.id
  group by c.id;

revoke all on public.candidate_vote_totals from anon, authenticated;
grant select on public.candidate_vote_totals to anon, authenticated, service_role;

-- Vote atomique : contrôle ouverture + limite 24 h + candidature approuvée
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
    and created_at > now() - interval '24 hours';

  if v_recent > 0 then
    return 'already_voted';
  end if;

  insert into public.votes (candidate_id, voter_email)
  values (p_candidate_id, lower(trim(p_email)));

  return 'ok';
end;
$$;

revoke all on function public.cast_vote(text, uuid) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- 4. Critères et notes du jury
-- -----------------------------------------------------------------------------
create table if not exists public.criteria (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  description text not null default '',
  weight int not null default 1 check (weight between 1 and 10),
  position int not null default 0,
  active boolean not null default true
);

alter table public.criteria enable row level security;

drop policy if exists "critères : lecture" on public.criteria;
create policy "critères : lecture" on public.criteria
  for select using (true);

drop policy if exists "critères : admin tout" on public.criteria;
create policy "critères : admin tout" on public.criteria
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  jury_id uuid not null references public.profiles(id) on delete cascade,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  criterion_id uuid not null references public.criteria(id) on delete cascade,
  score int not null check (score between 0 and 10),
  comment text not null default '',
  updated_at timestamptz not null default now(),
  unique (jury_id, candidate_id, criterion_id)
);

create index if not exists scores_candidate_idx on public.scores (candidate_id);
create index if not exists scores_jury_idx on public.scores (jury_id);

alter table public.scores enable row level security;

drop policy if exists "notes : le juré et ses notes" on public.scores;
create policy "notes : le juré et ses notes" on public.scores
  for all using (
    jury_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'jury')
  ) with check (
    jury_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'jury')
    and exists (select 1 from public.candidates c where c.id = candidate_id and c.status = 'approved')
  );

drop policy if exists "notes : lecture admin" on public.scores;
create policy "notes : lecture admin" on public.scores
  for select using (public.is_admin());

drop policy if exists "notes : admin tout" on public.scores;
create policy "notes : admin tout" on public.scores
  for all using (public.is_admin()) with check (public.is_admin());

-- Moyenne pondérée par candidate (réservée à l'administration)
create or replace view public.candidate_jury_results as
  select
    s.candidate_id,
    count(distinct s.jury_id)::int as jury_count,
    round(sum(s.score::numeric * c.weight) / nullif(sum(c.weight), 0), 2) as weighted_score
  from public.scores s
  join public.criteria c on c.id = s.criterion_id and c.active
  group by s.candidate_id;

revoke all on public.candidate_jury_results from anon, authenticated;
grant select on public.candidate_jury_results to service_role;

-- -----------------------------------------------------------------------------
-- 5. Réglages du concours
-- -----------------------------------------------------------------------------
create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);

alter table public.settings enable row level security;

drop policy if exists "réglages : lecture publique" on public.settings;
create policy "réglages : lecture publique" on public.settings
  for select using (true);

drop policy if exists "réglages : admin tout" on public.settings;
create policy "réglages : admin tout" on public.settings
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Stockage des photos (bucket privé, accès par URLs signées côté serveur)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-photos',
  'candidate-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "photos storage : dépôt candidate" on storage.objects;
create policy "photos storage : dépôt candidate" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'candidate-photos'
    and exists (
      select 1 from public.candidates c
      where c.id::text = split_part(name, '/', 1)
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "photos storage : lecture candidate" on storage.objects;
create policy "photos storage : lecture candidate" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'candidate-photos'
    and exists (
      select 1 from public.candidates c
      where c.id::text = split_part(name, '/', 1)
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "photos storage : suppression candidate" on storage.objects;
create policy "photos storage : suppression candidate" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'candidate-photos'
    and exists (
      select 1 from public.candidates c
      where c.id::text = split_part(name, '/', 1)
        and c.user_id = auth.uid()
    )
  );
