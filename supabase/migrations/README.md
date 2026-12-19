# Migrations Supabase

Le schéma Gaston Club est appliqué dans le projet `nicostpierre` (migration `gaston_club_schema`) :
tables `films`, `discs`, `wishlist`, `letterboxd_entries`, `settings`, `feed_posts` (plus `points_figes` : les points déjà donnés, qui ne sont plus recalculés).
Chaque table porte un `user_id` (défaut `auth.uid()`) et une politique RLS `proprietaire`
(`user_id = auth.uid()`). Le rôle `anon` n'a aucun accès.
Un index unique empêche les doublons Letterboxd (film + date de visionnement + revoyure).
