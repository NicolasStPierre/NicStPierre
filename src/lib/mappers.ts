// Conversion des lignes Supabase (jointures PostgREST) vers les types de l'app. Fonctions pures.
import type { Accent, Disc, FeedPost, Format, Serie, Settings, WishItem } from "./types";
import { scoreFr, verdict } from "./scoring";

export interface EntryRow { rating: number | string | null; watched_on: string | null; rewatch: boolean }
export interface FilmRow {
  id: string; tmdb_id: number; title: string; year: number | null; runtime: number | null; director: string | null;
  genres: string[]; overview: string | null; poster_path: string | null; backdrop_path: string | null; logo_path: string | null; countries?: string[] | null; quebec?: boolean | null; noel?: boolean | null; collection_id?: number | null; sortie_le?: string | null;
  letterboxd_entries?: EntryRow[];
}
export interface DiscRow {
  id: string; film_id: string; format: Format; price: number | string | null; purchased_on: string;
  box_title?: string | null; main_is_box?: boolean; aspect_ratio: string | null; hdr: string | null; sound: string | null; subtitles: string | null; region: string | null; extras: string | null;
  films: FilmRow | null;
  disc_films?: { position: number; films: FilmRow | null }[];
}
export interface WishRow {
  id: string; film_id: string; taste_score: number | string | null; taste_note: string | null; replay_score: number | string | null; replay_note: string | null;
  films: FilmRow | null;
}
export interface FeedRow { id: string; character: string; body: string; created_at: string; film_id: string | null; films: FilmRow | null }

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Number(v));
const ACCENTS: Accent[] = ["O", "Y", "B", "D"];
export const accentOf = (tmdbId: number): Accent => ACCENTS[Math.abs(tmdbId) % 4];

/** Ambiances déduites des genres (pas de colonne dédiée). */
export function moodsOf(genres: string[]): string[] {
  const g = genres.map((x) => x.toLowerCase());
  const has = (...l: string[]) => g.some((x) => l.includes(x));
  const m: string[] = [];
  if (has("thriller", "policier", "science-fiction", "horreur", "crime", "mystère")) m.push("pluie");
  if (has("action", "aventure", "guerre")) m.push("adrénaline");
  if (has("science-fiction", "mystère", "drame")) m.push("cerveau");
  if (has("animation", "fantastique", "famille", "familial", "comédie")) m.push("douceur");
  return m;
}

/** Dernier visionnement et dernière note, d'après Letterboxd (seule source de ce qui est vu). */
export function lastSeen(entries: EntryRow[] = []) {
  const byDate = [...entries].sort((a, b) => (b.watched_on ?? "").localeCompare(a.watched_on ?? ""));
  return {
    watched: byDate.find((e) => e.watched_on)?.watched_on ?? null,
    rating: num(byDate.find((e) => e.rating !== null)?.rating),
    dates: byDate.flatMap((e) => (e.watched_on ? [e.watched_on] : [])).reverse(), // tous les visionnements datés, du plus ancien au plus récent
  };
}

export function toDisc(r: DiscRow): Disc {
  const f = r.films;
  const seen = lastSeen(f?.letterboxd_entries);
  const genres = f?.genres ?? [];
  return {
    id: r.id, filmId: r.film_id,
    title: f?.title ?? "Sans titre", year: f?.year ?? 0, director: f?.director ?? "", runtime: f?.runtime ?? 0,
    genres, moods: moodsOf(genres), format: r.format, accent: accentOf(f?.tmdb_id ?? 0),
    price: num(r.price) ?? 0, priceKnown: r.price !== null && r.price !== undefined, purchased: r.purchased_on, seen: (f?.letterboxd_entries?.length ?? 0) > 0, watched: seen.watched, rating: seen.rating, views: f?.letterboxd_entries?.length ?? 0, dates: seen.dates,
    compilation: [...(r.disc_films ?? [])].sort((a, b) => a.position - b.position).flatMap((x) => {
      const c = x.films;
      if (!c) return [];
      const v = lastSeen(c.letterboxd_entries);
      return [{ filmId: c.id, title: c.title, year: c.year ?? 0, runtime: c.runtime ?? 0, director: c.director ?? "", genres: c.genres ?? [], posterPath: c.poster_path, backdropPath: c.backdrop_path, logoPath: c.logo_path, synopsis: c.overview, rating: v.rating, views: c.letterboxd_entries?.length ?? 0, dates: v.dates, seen: (c.letterboxd_entries?.length ?? 0) > 0, watched: v.watched, pays: c.countries ?? [], quebec: c.quebec ?? false, noel: c.noel ?? false, tmdbId: c.tmdb_id, saga: c.collection_id ?? null, sortie: c.sortie_le ?? null }];
    }),
    boxTitle: r.box_title ?? null, mainIsBox: r.main_is_box ?? false,
    ratio: r.aspect_ratio ?? "", hdr: r.hdr ?? "", sound: r.sound ?? "", subs: r.subtitles ?? "", region: r.region ?? "", bonus: r.extras ?? "",
    synopsis: f?.overview ?? undefined, posterPath: f?.poster_path, backdropPath: f?.backdrop_path, logoPath: f?.logo_path,
    pays: f?.countries ?? [], quebec: f?.quebec ?? false, noel: f?.noel ?? false, tmdbId: f?.tmdb_id, saga: f?.collection_id ?? null, sortie: f?.sortie_le ?? null,
  };
}

export interface SerieRow {
  id: string; tmdb_id: number; title: string; creator: string | null; first_year: number | null; last_year: number | null; overview: string | null; genres: string[];
  poster_path: string | null; backdrop_path: string | null; logo_path: string | null; seasons: Serie["seasons"]; owned_seasons: number[]; seen_seasons: number[]; seen_dates?: Record<string, string> | null;
  format: Format; discs_count: number; price: number | string | null; purchased_on: string; aspect_ratio: string | null;
}

/** Les genres de séries chez TMDB sont parfois doubles (« Action & Adventure ») : on les ramène aux genres des films pour partager les catégories. */
const GENRES_TV: Record<string, string[]> = {
  "Action & Adventure": ["Action", "Aventure"], "Sci-Fi & Fantasy": ["Science-Fiction", "Fantastique"], "War & Politics": ["Guerre"],
  "Action et aventure": ["Action", "Aventure"], "Science-fiction et fantastique": ["Science-Fiction", "Fantastique"], "Guerre et politique": ["Guerre"],
  Kids: ["Famille"], Enfants: ["Famille"],
};
const genresSerie = (g: string[]) => [...new Set((g ?? []).flatMap((x) => GENRES_TV[x] ?? [x]))].filter((x) => !["Soap", "Talk", "Reality", "Téléréalité", "Talk-show", "Feuilleton"].includes(x));

export const toSerie = (r: SerieRow): Serie => ({
  id: r.id, tmdbId: r.tmdb_id, title: r.title, creator: r.creator ?? "", firstYear: r.first_year, lastYear: r.last_year, overview: r.overview ?? "",
  genres: genresSerie(r.genres), posterPath: r.poster_path, backdropPath: r.backdrop_path, logoPath: r.logo_path, accent: accentOf(r.tmdb_id),
  seasons: [...(r.seasons ?? [])].sort((a, b) => a.n - b.n), owned: [...(r.owned_seasons ?? [])].sort((a, b) => a - b), seen: r.seen_seasons ?? [], seenDates: r.seen_dates ?? {},
  format: r.format, discsCount: r.discs_count, price: num(r.price) ?? 0, priceKnown: r.price !== null && r.price !== undefined, purchased: r.purchased_on, ratio: r.aspect_ratio ?? "",
});

export function toWish(r: WishRow): WishItem {
  const f = r.films;
  const seen = lastSeen(f?.letterboxd_entries);
  const opinion = seen.rating === null ? null : seen.rating * 2; // 5 étoiles = 10 sur 10
  const item: WishItem = {
    id: r.id, filmId: r.film_id, tmdbId: f?.tmdb_id, title: f?.title ?? "Sans titre", year: f?.year ?? 0, director: f?.director ?? "", runtime: f?.runtime ?? 0,
    genre: f?.genres?.[0] ?? "", accent: accentOf(f?.tmdb_id ?? 0),
    tastes: num(r.taste_score), opinion, rating: seen.rating, replay: num(r.replay_score),
    why: "", tastesNote: r.taste_note ?? "Pas encore assez de notes pour estimer tes goûts.", replayNote: r.replay_note ?? "Pas assez de films vus pour estimer la rejouabilité.",
    posterPath: f?.poster_path, backdropPath: f?.backdrop_path ?? null, logoPath: f?.logo_path ?? null, genres: f?.genres ?? [], overview: f?.overview ?? null,
  };
  item.why = opinion === null ? "Pas encore vu. Regarde-le avant d'acheter." : item.tastesNote;
  return item;
}

export const toSettings = (r: { gaston_monthly: number | string; netflix_monthly: number | string; letterboxd_rss_url: string | null; resale_pct?: number | string; views_factor?: number | string; player_price?: number | string; player_months?: number | string } | null): Settings => ({
  gastonMonthly: num(r?.gaston_monthly) ?? 17, netflixMonthly: num(r?.netflix_monthly) ?? 18, letterboxdRssUrl: r?.letterboxd_rss_url ?? null,
  resalePct: num(r?.resale_pct) ?? 30, viewsFactor: num(r?.views_factor) ?? 2, playerPrice: num(r?.player_price) ?? 0, playerMonths: num(r?.player_months) ?? 84,
});

const LETTERBOXD = { letter: "L", accent: "L" as FeedPost["accent"], tag: "Letterboxd" };

export function ilYa(iso: string, now = new Date()): string {
  const min = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (min < 60) return min < 2 ? "à l'instant" : `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  return j === 1 ? "hier" : `il y a ${j} j`;
}

const ZONE_MTL = "America/Toronto";
const jourMtl = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE_MTL }).format(d);
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Le jour du post, à Montréal : « Aujourd'hui », « Hier » ou « Samedi 13 décembre ». */
function jourEtiquette(d: Date, now: Date): { jour: string; label: string; heure: string } {
  const jour = jourMtl(d);
  const label = jour === jourMtl(now) ? "Aujourd'hui" : jour === jourMtl(new Date(now.getTime() - 864e5)) ? "Hier"
    : majuscule(new Intl.DateTimeFormat("fr-CA", { timeZone: ZONE_MTL, weekday: "long", day: "numeric", month: "long" }).format(d));
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONE_MTL, hourCycle: "h23", hour: "numeric", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { jour, label, heure: `${Number(parts.hour)} h ${parts.minute}` };
}

export function toFeedPost(r: FeedRow, discByFilm: Map<string, Disc>, wishByFilm: Map<string, WishItem>, now = new Date()): FeedPost {
  const p = LETTERBOXD;
  const disc = r.film_id ? discByFilm.get(r.film_id) : undefined;
  const wish = r.film_id ? wishByFilm.get(r.film_id) : undefined;
  const f = r.films;
  const film: FeedPost["film"] = f
    ? {
        filmId: f.id, title: f.title, accent: accentOf(f.tmdb_id), posterPath: f.poster_path, backdropPath: f.backdrop_path, discId: disc?.id, wishId: wish?.id,
        sub: disc ? disc.format : wish ? `Indice d'achat · ${scoreFr(verdict(wish).n)} sur 10` : "Pas dans ta collection",
      }
    : null;
  // « Tu as vu Dune, ★★★★½. Il sort de tes suggestions. » : les étoiles et la suite sont affichées à part
  const m = /^Tu as vu (.+), ([★½]+)\.\s*(.*)$/s.exec(r.body);
  const { jour, label, heure } = jourEtiquette(new Date(r.created_at), now);
  return { id: r.id, name: r.character, tag: p.tag, letter: p.letter, accent: p.accent, time: ilYa(r.created_at, now), text: r.body, jour, jourLabel: label, heure, etoiles: m ? m[2] : null, note: m && m[3] ? m[3] : null, gain: null, film };
}
