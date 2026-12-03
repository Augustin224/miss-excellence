-- =============================================================================
-- Vote gratuit : une seule fois toutes les 12 heures (au lieu de 24 h)
-- À exécuter dans Supabase → SQL Editor après 001, 002 et 003.
-- =============================================================================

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
    and created_at > now() - interval '12 hours';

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
