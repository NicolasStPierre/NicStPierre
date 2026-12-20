-- Films de Noël (mot-clé TMDB « christmas ») : pour la promo « Temps des fêtes ».
-- null = pas encore vérifié (le cron le remplit, quelques films à chaque passage).
alter table public.films add column if not exists noel boolean;
