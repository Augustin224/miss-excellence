-- Données de départ : critères du jury et réglages.

insert into public.criteria (label, description, weight, position)
select * from (values
  ('Présence & allure', 'Port, prestance et aisance sur scène', 3, 1),
  ('Éloquence', 'Qualité d''expression, clarté et conviction du discours', 3, 2),
  ('Culture générale', 'Pertinence des réponses et ouverture d''esprit', 2, 3),
  ('Tenue & style', 'Cohérence, élégance et soin de la présentation', 2, 4)
) as v(label, description, weight, position)
where not exists (select 1 from public.criteria);

insert into public.settings (key, value) values
  ('voting_open', 'false'::jsonb),
  ('show_vote_counts', 'true'::jsonb),
  ('show_public_ranking', 'false'::jsonb),
  ('inscriptions_open', 'true'::jsonb),
  ('contest_name', '"Miss Excellence"'::jsonb),
  ('contest_edition', '"Édition 2027"'::jsonb)
on conflict (key) do nothing;
