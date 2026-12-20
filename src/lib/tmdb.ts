import "server-only";
import { NB_AFFICHE, type DatesTmdb, type FilmAffiche } from "./salle";
import type { SaisonTmdb, TmdbFilm, TmdbHit, TmdbSerie } from "./tmdb-types";

const BASE = "https://api.themoviedb.org/3";
const LANG = "fr-CA";

/** TMDB_API_KEY accepte le jeton de lecture (v4, commence par eyJ) ou la clé API (v3). */
function auth(): { headers: Record<string, string>; query: Record<string, string> } {
  const k = process.env.TMDB_API_KEY;
  if (!k) throw new Error("TMDB_API_KEY manquante");
  return k.startsWith("eyJ") ? { headers: { Authorization: `Bearer ${k}` }, query: {} } : { headers: {}, query: { api_key: k } };
}

async function get<T>(path: string, params: Record<string, string> = {}, revalidate = 60 * 60 * 24): Promise<T> {
  const a = auth();
  const url = new URL(BASE + path);
  Object.entries({ ...params, ...a.query }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { headers: { Accept: "application/json", ...a.headers }, next: { revalidate } });
  if (!res.ok) throw new Error(`TMDB ${path} : ${res.status}`);
  return (await res.json()) as T;
}

interface RawMovie {
  id: number; title: string; original_title: string; release_date?: string | null; poster_path: string | null; backdrop_path: string | null; original_language?: string;
  images?: { logos: { file_path: string; iso_639_1: string | null; vote_average: number; width: number }[] };
  overview?: string; runtime?: number | null; genres?: { name: string }[]; popularity?: number; adult?: boolean; vote_average?: number; vote_count?: number; release_dates?: DatesTmdb["release_dates"];
  keywords?: { keywords: { id: number; name: string }[] };
  credits?: { crew: { job: string; name: string; id?: number }[] }; production_countries?: { iso_3166_1: string }[]; belongs_to_collection?: { id: number; name: string } | null;
}

const year = (d?: string | null) => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null);
/** Texte en alphabet latin (lettres accentuées, chiffres, ponctuation) : affichable avec Anton et Outfit. */
const latin = (t: string) => /^[\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}]+$/u.test(t);

/** Titre en version originale : français pour un film français, anglais pour un film anglais, espagnol pour un film espagnol.
 *  Les alphabets que les polices de l'app ne couvrent pas (coréen, japonais, etc.) gardent le titre TMDB en français. */
export const titreVO = (m: { title: string; original_title: string }) => (m.original_title && latin(m.original_title) ? m.original_title : m.title);

/** Logo de titre : dans la langue d'origine du film d'abord, puis anglais, sans texte, français. Le mieux noté gagne. */
export function choisirLogo(m: RawMovie): string | null {
  const logos = m.images?.logos ?? [];
  if (!logos.length) return null;
  const ordre = [m.original_language ?? "", "en", null, "fr"];
  const rang = (l: { iso_639_1: string | null }) => { const i = ordre.indexOf(l.iso_639_1 as never); return i < 0 ? 9 : i; };
  return [...logos].sort((a, b) => rang(a) - rang(b) || b.vote_average - a.vote_average || b.width - a.width)[0].file_path;
}

const hit = (m: RawMovie): TmdbHit => ({
  tmdbId: m.id, title: titreVO(m), originalTitle: m.original_title, year: year(m.release_date), posterPath: m.poster_path, backdropPath: m.backdrop_path,
});

export async function searchMovies(query: string, anneeFiltre?: number | null): Promise<TmdbHit[]> {
  const q = query.trim();
  if (!q) return [];
  const params: Record<string, string> = { query: q, language: LANG, include_adult: "false" };
  if (anneeFiltre) params.year = String(anneeFiltre);
  const data = await get<{ results: RawMovie[] }>("/search/movie", params);
  return data.results.slice(0, 8).map(hit);
}

/** Un réalisateur né au Québec rend son film québécois (Villeneuve, Dolan, Vallée…), même produit ailleurs. */
async function neAuQuebec(ids: number[]): Promise<boolean> {
  const l = await Promise.all(ids.slice(0, 2).map((id) => get<{ place_of_birth?: string | null }>(`/person/${id}`, { language: "en-US" }, 60 * 60 * 24 * 30).then((p) => /qu[ée]bec/i.test(p.place_of_birth ?? "")).catch(() => false)));
  return l.some(Boolean);
}

/** Québécois : coproduit au Canada et en français, ou réalisé par quelqu'un né au Québec. */
export const filmQuebecois = (pays: string[], langue: string | undefined, realisateurQuebecois: boolean) => (pays.includes("CA") && langue === "fr") || realisateurQuebecois;

/** Le mot-clé TMDB « christmas » : un film de Noël, quel que soit son genre (Love Actually est une comédie romantique). */
const MOT_CLE_NOEL = 207317;

export async function movieDetails(tmdbId: number): Promise<TmdbFilm> {
  const m = await get<RawMovie>(`/movie/${tmdbId}`, { language: LANG, append_to_response: "credits,images,keywords", include_image_language: "fr,en,null" });
  let overview = m.overview?.trim() || null;
  if (!overview) overview = (await get<RawMovie>(`/movie/${tmdbId}`, { language: "en-US" })).overview?.trim() || null; // synopsis de repli
  const realisateurs = (m.credits?.crew ?? []).filter((c) => c.job === "Director");
  const directors = realisateurs.map((c) => c.name);
  const countries = (m.production_countries ?? []).map((c) => c.iso_3166_1);
  const quebec = filmQuebecois(countries, m.original_language, await neAuQuebec(realisateurs.flatMap((c) => (c.id ? [c.id] : []))));
  return {
    ...hit(m), runtime: m.runtime || null, director: directors.join(", ") || null,
    genres: (m.genres ?? []).map((g) => g.name), overview, logoPath: choisirLogo(m), countries, quebec, noel: (m.keywords?.keywords ?? []).some((k) => k.id === MOT_CLE_NOEL),
    sortie: m.release_date && /^\d{4}-\d{2}-\d{2}$/.test(m.release_date) ? m.release_date : null,
    saga: m.belongs_to_collection ? { id: m.belongs_to_collection.id, nom: m.belongs_to_collection.name } : null,
  };
}

interface RawTv {
  id: number; name: string; original_name: string; first_air_date?: string | null; last_air_date?: string | null; poster_path: string | null; backdrop_path: string | null; original_language?: string;
  overview?: string; genres?: { name: string }[]; created_by?: { name: string }[]; episode_run_time?: number[];
  seasons?: { season_number: number; episode_count: number; air_date: string | null }[];
  images?: RawMovie["images"];
}
interface RawSeason { episodes?: { runtime: number | null }[] }

const hitSerie = (m: RawTv): TmdbHit => ({
  tmdbId: m.id, title: titreVO({ title: m.name, original_title: m.original_name }), originalTitle: m.original_name, year: year(m.first_air_date), posterPath: m.poster_path, backdropPath: m.backdrop_path,
});

export async function searchSeries(query: string): Promise<TmdbHit[]> {
  const q = query.trim();
  if (!q) return [];
  const data = await get<{ results: RawTv[] }>("/search/tv", { query: q, language: LANG, include_adult: "false" });
  return data.results.slice(0, 8).map(hitSerie);
}

/** Série : détails, et pour chaque saison le nombre d'épisodes et la durée totale (somme des épisodes). Les saisons spéciales (n° 0) sont ignorées. */
export async function tvDetails(tmdbId: number): Promise<TmdbSerie> {
  const m = await get<RawTv>(`/tv/${tmdbId}`, { language: LANG, append_to_response: "images", include_image_language: "fr,en,null" });
  let overview = m.overview?.trim() || null;
  if (!overview) overview = (await get<RawTv>(`/tv/${tmdbId}`, { language: "en-US" })).overview?.trim() || null;
  const parDefaut = m.episode_run_time?.[0] || 45;
  const liste = (m.seasons ?? []).filter((x) => x.season_number > 0 && x.episode_count > 0).slice(0, 40);
  const seasons: SaisonTmdb[] = await Promise.all(liste.map(async (x) => {
    let minutes = x.episode_count * parDefaut;
    try {
      const d = await get<RawSeason>(`/tv/${tmdbId}/season/${x.season_number}`, { language: LANG });
      const eps = d.episodes ?? [];
      if (eps.length) minutes = eps.reduce((a, e) => a + (e.runtime || parDefaut), 0);
    } catch { /* durée estimée */ }
    return { n: x.season_number, episodes: x.episode_count, year: year(x.air_date), minutes };
  }));
  return {
    ...hitSerie(m), creator: (m.created_by ?? []).map((c) => c.name).join(", ") || null,
    firstYear: year(m.first_air_date), lastYear: year(m.last_air_date), overview, genres: (m.genres ?? []).map((g) => g.name),
    logoPath: choisirLogo(m as unknown as RawMovie), seasons,
  };
}

/** Dates de sortie d'un film (dont les dates canadiennes), pour savoir quand il était en salle. */
export async function datesSortie(tmdbId: number): Promise<DatesTmdb> {
  return get<DatesTmdb>(`/movie/${tmdbId}`, { append_to_response: "release_dates" });
}

/** Les films les plus populaires à l'affiche au Canada en ce moment : alphabet latin seulement (les polices de l'app), affiche obligatoire. */
export async function aLAffiche(nb = NB_AFFICHE): Promise<FilmAffiche[]> {
  const pages = await Promise.all([1, 2, 3, 4, 5].map((page) =>
    get<{ results: RawMovie[] }>("/movie/now_playing", { region: "CA", language: LANG, page: String(page) }, 60 * 60 * 6).then((r) => r.results).catch(() => [] as RawMovie[])));
  const vus = new Set<number>();
  return pages.flat()
    .filter((m) => m.poster_path && !m.adult && !vus.has(m.id) && vus.add(m.id) && latin(titreVO(m)))
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
    .slice(0, nb)
    .map((m) => ({ tmdbId: m.id, titre: titreVO(m), posterPath: m.poster_path! }));
}

export interface FicheSalle extends TmdbFilm { note: number | null; votes: number | null; dates: DatesTmdb }

/** Tout ce qu'il faut pour la fiche d'un film à l'affiche : détails, logo, note TMDB et dates de sortie, en un seul appel. */
export async function ficheSalle(tmdbId: number): Promise<FicheSalle> {
  const m = await get<RawMovie>(`/movie/${tmdbId}`, { language: LANG, append_to_response: "credits,images,release_dates", include_image_language: "fr,en,null" }, 60 * 60 * 6);
  let overview = m.overview?.trim() || null;
  if (!overview) overview = (await get<RawMovie>(`/movie/${tmdbId}`, { language: "en-US" }, 60 * 60 * 6)).overview?.trim() || null;
  const directors = (m.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name);
  return {
    ...hit(m), runtime: m.runtime || null, director: directors.join(", ") || null, genres: (m.genres ?? []).map((g) => g.name), overview, logoPath: choisirLogo(m),
    note: m.vote_count ? Math.round((m.vote_average ?? 0) * 10) / 10 : null, votes: m.vote_count || null,
    dates: { release_date: m.release_date, release_dates: m.release_dates },
  };
}

export interface PartieSaga { tmdbId: number; titre: string; sortie: string | null; posterPath: string | null }

/** Les films d'une saga (collection TMDB), du plus ancien au plus récent. */
export async function partiesDeSaga(id: number): Promise<PartieSaga[]> {
  const c = await get<{ parts?: RawMovie[] }>(`/collection/${id}`, { language: LANG });
  return (c.parts ?? [])
    .map((m) => ({ tmdbId: m.id, titre: titreVO(m), sortie: m.release_date && /^\d{4}-\d{2}-\d{2}$/.test(m.release_date) ? m.release_date : null, posterPath: m.poster_path }))
    .sort((a, b) => (a.sortie ?? "9999").localeCompare(b.sortie ?? "9999"));
}

/** Les identifiants TMDB de tous les films à l'affiche au Canada en ce moment. */
export async function idsALAffiche(): Promise<Set<number>> {
  const pages = await Promise.all([1, 2, 3, 4, 5].map((page) =>
    get<{ results: RawMovie[] }>("/movie/now_playing", { region: "CA", language: LANG, page: String(page) }, 60 * 60 * 6).then((r) => r.results).catch(() => [] as RawMovie[])));
  return new Set(pages.flat().map((m) => m.id));
}
