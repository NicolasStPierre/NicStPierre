import { indexRejouabilite } from "./replay-index";
import { accentOf, lastSeen, moodsOf, type FilmRow } from "./mappers";
import type { Disc } from "./types";

export interface Achat { tmdbId: number; filmId: string; title: string; year: number; director: string; posterPath: string | null; rating: number; ir: number; indice: number; raison: string }

/** Un film vu sur Letterboxd, qu'on ne possède pas, vu comme un disque (Blu-ray) pour mesurer sa rejouabilité. */
function filmEnTuile(f: FilmRow): Disc {
  const v = lastSeen(f.letterboxd_entries);
  const n = f.letterboxd_entries?.length ?? 0;
  return {
    id: f.id, filmId: f.id, title: f.title, year: f.year ?? 0, director: f.director ?? "", runtime: f.runtime ?? 0, genres: f.genres ?? [], moods: moodsOf(f.genres ?? []),
    format: "Blu-ray", accent: accentOf(f.tmdb_id), price: 0, priceKnown: false, purchased: "", seen: n > 0, watched: v.watched, rating: v.rating,
    views: n, compilation: [], boxTitle: null, mainIsBox: false, ratio: "", hdr: "", sound: "", subs: "", region: "", bonus: "",
    posterPath: f.poster_path, backdropPath: f.backdrop_path, logoPath: f.logo_path,
  };
}

/** Parmi les films déjà vus sur Letterboxd (ni possédés, ni sur la wishlist), ceux qui valent un achat :
 *  indice d'achat = moyenne de ta note (sur 10) et de la rejouabilité du film (sur 10). Seuls les films notés 3,5 étoiles ou plus passent. */
export function suggestionsAchat(films: FilmRow[], possedes: Disc[], exclus: Set<string>, n = 12): Achat[] {
  const vus = films.filter((f) => (f.letterboxd_entries?.length ?? 0) > 0).map(filmEnTuile);
  const ids = new Set(possedes.flatMap((d) => [d.filmId, ...d.compilation.map((c) => c.filmId)]));
  const contexte = [...possedes, ...vus.filter((t) => !ids.has(t.filmId))]; // les goûts se lisent sur tout ce qui est vu, possédé ou non, sans compter deux fois
  return vus
    .filter((t) => !exclus.has(t.filmId) && t.rating !== null && t.rating >= 3.5)
    .map((t) => {
      const ir = indexRejouabilite(t, contexte).IR;
      const indice = Math.round((((t.rating ?? 0) * 2 + ir) / 2) * 10) / 10;
      const f = films.find((x) => x.id === t.filmId)!;
      return { tmdbId: f.tmdb_id, filmId: t.filmId, title: t.title, year: t.year, director: t.director, posterPath: t.posterPath ?? null, rating: t.rating ?? 0, ir, indice, raison: "" };
    })
    .sort((a, b) => b.indice - a.indice)
    .slice(0, n);
}
