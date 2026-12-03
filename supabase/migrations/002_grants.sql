-- =============================================================================
-- Droits d'accès pour les rôles Supabase (à exécuter après 001_init.sql)
-- La sécurité des lignes reste garantie par les politiques RLS.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Codes de vote : serveur uniquement
revoke all on public.vote_codes from anon, authenticated;
grant all on public.vote_codes to service_role;

-- Votes : écriture uniquement via la fonction cast_vote
revoke insert, update, delete on public.votes from anon, authenticated;
grant select on public.votes to anon, authenticated;
grant all on public.votes to service_role;

revoke execute on function public.cast_vote(text, uuid) from public, anon, authenticated;
grant execute on function public.cast_vote(text, uuid) to service_role;

-- Vues
revoke all on public.candidate_vote_totals from anon, authenticated;
grant select on public.candidate_vote_totals to anon, authenticated, service_role;

revoke all on public.candidate_jury_results from anon, authenticated;
grant select on public.candidate_jury_results to service_role;

-- Futures tables et séquences créées dans public
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
