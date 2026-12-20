import { cache } from "react";
import "server-only";
import { toDisc, toFeedPost, toSerie, toSettings, toWish, type DiscRow, type SerieRow, type FeedRow, type WishRow } from "./mappers";
import { estInvite, pourInvite, serieInvite } from "./profil";
import { supabaseAdmin } from "./supabase/admin";
import { supabaseServer } from "./supabase/server";
import { suggestionsAchat, type Achat } from "./achats";
import { parFilm } from "./suggest";
import type { FilmRow } from "./mappers";
import { visionnementsEnSalle } from "./cinema";
import type { Entree } from "./jeu";
import type { Disc, FeedPost, Serie, Settings, WishItem } from "./types";

const FILM = "films(*, letterboxd_entries(rating, watched_on, rewatch))";
// Un disque a un film principal (film_id) et, pour une compilation, d'autres films (disc_films) : on précise la relation à suivre.
const DISC = `*, films!discs_film_id_fkey(*, letterboxd_entries(rating, watched_on, rewatch)), disc_films(position, films(*, letterboxd_entries(rating, watched_on, rewatch)))`;

export const getDiscs = cache(async (): Promise<Disc[]> => {
  if (await estInvite()) {
    // Profil invité : lecture avec la clé service role, mais seulement le catalogue, nettoyé de toute donnée personnelle.
    const { data, error } = await supabaseAdmin().from("discs").select(DISC).order("purchased_on", { ascending: false });
    if (error) throw new Error(`discs: ${error.message}`);
    return (data as unknown as DiscRow[]).map((r) => pourInvite(toDisc(r)));
  }
  const sb = await supabaseServer();
  const { data, error } = await sb.from("discs").select(DISC).order("purchased_on", { ascending: false });
  if (error) throw new Error(`discs: ${error.message}`);
  return (data as unknown as DiscRow[]).map(toDisc);
});

export async function getDisc(id: string): Promise<Disc | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (await estInvite()) {
    const { data, error } = await supabaseAdmin().from("discs").select(DISC).eq("id", id).maybeSingle();
    if (error) throw new Error(`disc: ${error.message}`);
    return data ? pourInvite(toDisc(data as unknown as DiscRow)) : null;
  }
  const sb = await supabaseServer();
  const { data, error } = await sb.from("discs").select(DISC).eq("id", id).maybeSingle();
  if (error) throw new Error(`disc: ${error.message}`);
  return data ? toDisc(data as unknown as DiscRow) : null;
}

export async function getSeries(): Promise<Serie[]> {
  const invite = await estInvite();
  const sb = invite ? supabaseAdmin() : await supabaseServer();
  const { data, error } = await sb.from("series").select("*").order("purchased_on", { ascending: false });
  if (error) throw new Error(`series: ${error.message}`);
  const l = (data as unknown as SerieRow[]).map(toSerie);
  return invite ? l.map(serieInvite) : l;
}

export async function getSerie(id: string): Promise<Serie | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const invite = await estInvite();
  const sb = invite ? supabaseAdmin() : await supabaseServer();
  const { data, error } = await sb.from("series").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`serie: ${error.message}`);
  if (!data) return null;
  const s = toSerie(data as unknown as SerieRow);
  return invite ? serieInvite(s) : s;
}

export async function getWishlist(): Promise<WishItem[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("wishlist").select(`*, ${FILM}`);
  if (error) throw new Error(`wishlist: ${error.message}`);
  return (data as unknown as WishRow[]).map(toWish);
}

/** Films vus sur Letterboxd qui vaudraient un achat, du meilleur au moins bon. */
export async function getSuggestionsAchat(): Promise<Achat[]> {
  const sb = await supabaseServer();
  const [films, discs, wish] = await Promise.all([
    sb.from("films").select("*, letterboxd_entries(rating, watched_on, rewatch)").limit(2000),
    getDiscs(),
    getWishlist(),
  ]);
  if (films.error) throw new Error(`films: ${films.error.message}`);
  const exclus = new Set<string>([...discs.flatMap((d) => [d.filmId, ...d.compilation.map((c) => c.filmId)]), ...wish.map((w) => w.filmId)]);
  return suggestionsAchat(films.data as unknown as FilmRow[], exclus);
}

export async function getWish(id: string): Promise<WishItem | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = await supabaseServer();
  const { data, error } = await sb.from("wishlist").select(`*, ${FILM}`).eq("id", id).maybeSingle();
  if (error) throw new Error(`wish: ${error.message}`);
  return data ? toWish(data as unknown as WishRow) : null;
}

export async function getDatesVues(): Promise<string[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("letterboxd_entries").select("watched_on").not("watched_on", "is", null).limit(5000);
  if (error) throw new Error(`entrées: ${error.message}`);
  return (data ?? []).map((r) => r.watched_on as string);
}

/** Tous les visionnements datés du journal Letterboxd, avec leur film : sert à repérer ceux qui n'ont pas eu lieu sur disque. */
export async function getEntrees(): Promise<Entree[]> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("letterboxd_entries").select("film_id, watched_on, films(title, tmdb_id, year)").not("watched_on", "is", null).limit(5000);
  if (error) throw new Error(`entrées: ${error.message}`);
  type Film = { title: string; tmdb_id: number; year: number | null };
  const l = (data as unknown as { film_id: string; watched_on: string; films: Film | Film[] | null }[]).map((r) => {
    const f = Array.isArray(r.films) ? r.films[0] : r.films;
    return { filmId: r.film_id, date: r.watched_on, titre: f?.title ?? "Sans titre", tmdbId: f?.tmdb_id ?? 0, annee: f?.year ?? null };
  });
  // les films vus au cinéma ne coûtent pas de points : on repère ceux qui étaient à l'affiche au Canada ce jour-là
  const salle = await visionnementsEnSalle(l.filter((x) => x.tmdbId));
  return l.map((x) => ({ filmId: x.filmId, titre: x.titre, date: x.date, tmdbId: x.tmdbId, salle: salle.has(`${x.tmdbId}:${x.date}`) }));
}

export async function getSettings(): Promise<Settings> {
  const sb = await supabaseServer();
  const { data } = await sb.from("settings").select("*").maybeSingle();
  return toSettings(data);
}

export async function getFeed(discsDeja?: Disc[]): Promise<{ posts: FeedPost[]; wishFilmIds: string[] }> {
  const sb = await supabaseServer();
  const [feed, discs, wish] = await Promise.all([
    sb.from("feed_posts").select(`*, ${FILM}`).eq("character", "Letterboxd").order("created_at", { ascending: false }).limit(50),
    discsDeja ?? getDiscs(),
    getWishlist(),
  ]);
  if (feed.error) throw new Error(`feed: ${feed.error.message}`);
  const dm = new Map(parFilm(discs).map((d) => [d.filmId, d])); // un film d'un coffret ou d'un autre disque compte aussi
  const wm = new Map(wish.map((w) => [w.filmId, w]));
  return { posts: (feed.data as unknown as FeedRow[]).map((r) => toFeedPost(r, dm, wm)), wishFilmIds: wish.map((w) => w.filmId) };
}

/** Les points déjà donnés (table `points_figes`) : ils gardent leur valeur même si la promo, la collection ou tes goûts changent après coup. Vide si la table n'existe pas encore. */
export async function getPointsFiges(): Promise<Map<string, { points: number; raisons: string[] }>> {
  try {
    const sb = await supabaseServer();
    const { data, error } = await sb.from("points_figes").select("cle, points, raisons").limit(20000);
    if (error) return new Map();
    return new Map((data as { cle: string; points: number; raisons: string[] | null }[]).map((r) => [r.cle, { points: r.points, raisons: r.raisons ?? [] }]));
  } catch {
    return new Map();
  }
}

/** Enregistre les gains qu'on voit pour la première fois. Sans effet (et sans erreur) si la table n'existe pas encore. */
export async function figerPoints(l: { cle?: string; date: string; filmId: string; titre: string; points: number; raisons: string[]; salle?: boolean }[]): Promise<void> {
  const rows = l.filter((x) => x.cle).map((x) => ({ cle: x.cle!, date: x.date, film_id: x.filmId || null, titre: x.titre, points: x.points, raisons: x.raisons, salle: !!x.salle }));
  if (!rows.length) return;
  try {
    const sb = await supabaseServer();
    await sb.from("points_figes").upsert(rows, { onConflict: "user_id,cle", ignoreDuplicates: true });
  } catch {
    /* pas grave : ce sera réessayé à la prochaine ouverture */
  }
}
