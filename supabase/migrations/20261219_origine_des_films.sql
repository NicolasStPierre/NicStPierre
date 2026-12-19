-- Origine des films : pour les fêtes du Québec (Saint-Jean) et du Canada (1er juillet).
-- `countries` : pays de production (codes ISO). `quebec` : film québécois (coproduction canadienne en français, ou réalisateur né au Québec).
-- `origine_at` : date de vérification ; null = pas encore vérifié (l'app les remplit d'elle-même, quelques-uns à chaque synchronisation).
alter table public.films
  add column if not exists countries text[] not null default '{}',
  add column if not exists quebec boolean not null default false,
  add column if not exists origine_at timestamptz;
