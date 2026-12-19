-- Séries : la date à laquelle chaque saison a été terminée, pour les points (1 point par heure).
-- `seen_dates` : { "1": "2026-12-19", "2": "2026-12-24" } (numéro de saison → jour, à Montréal).
alter table public.series add column if not exists seen_dates jsonb not null default '{}'::jsonb;

-- Les saisons déjà cochées n'avaient pas de date : on leur donne celle de la mise en place.
update public.series s
set seen_dates = coalesce((select jsonb_object_agg(n::text, '2026-12-19') from unnest(s.seen_seasons) as n), '{}'::jsonb)
where cardinality(s.seen_seasons) > 0 and s.seen_dates = '{}'::jsonb;
