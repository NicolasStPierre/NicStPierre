-- Points déjà donnés : une fois qu'un visionnement a rapporté (ou coûté) des points, sa valeur est gardée ici et n'est plus recalculée
-- (une promo, la collection ou tes goûts qui changent ensuite ne touchent plus le pointage passé).
-- `cle` : identifiant stable du gain (film:<film>:<date>:<n>, salle:<film>:<date>, perte:<film>:<date>, seuil:<date>, serie-jours:<date>, marathon:<nom>).
create table if not exists public.points_figes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cle text not null,
  date date not null,
  film_id uuid,
  titre text not null,
  points integer not null,
  raisons text[] not null default '{}',
  salle boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, cle)
);
alter table public.points_figes enable row level security;
create policy proprietaire on public.points_figes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
