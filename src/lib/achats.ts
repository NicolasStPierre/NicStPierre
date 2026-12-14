import { lastSeen, type FilmRow } from "./mappers";
import { scoreGouts, scoreRejouabilite, type NoteFilm, type VueFilm } from "./taste";

export interface Achat { tmdbId: number; filmId: string; title: string; year: number; posterPath: string | null; rating: number; gouts: number | null; replay: number | null; indice: number }

/** Parmi les films déjà vus sur Letterboxd (ni possédés, ni sur la wishlist), ceux qui valent un achat.
 *  C'est le même indice d'achat que la wishlist : moyenne de tes goûts, de ta note (sur 10) et de la rejouabilité.
 *  Seuls les films notés 3,5 étoiles ou plus passent. */
export function suggestionsAchat(films: FilmRow[], exclus: Set<string>, n = 12): Achat[] {
  const vusFilms = films.filter((f) => (f.letterboxd_entries?.length ?? 0) > 0);
  const note = (f: FilmRow) => lastSeen(f.letterboxd_entries).rating;
  const notes: NoteFilm[] = vusFilms.flatMap((f) => { const r = note(f); return r === null ? [] : [{ filmId: f.id, rating: r, genres: f.genres ?? [], director: f.director ?? "" }]; });
  const vus: VueFilm[] = vusFilms.map((f) => {
    const l = f.letterboxd_entries ?? [];
    return { filmId: f.id, genres: f.genres ?? [], director: f.director ?? "", vues: Math.max(l.length, 1 + l.filter((e) => e.rewatch).length), rating: note(f) };
  });

  return vusFilms
    .filter((f) => !exclus.has(f.id) && (note(f) ?? 0) >= 3.5)
    .map((f) => {
      const rating = note(f)!;
      const ref = { filmId: f.id, genres: f.genres ?? [], director: f.director ?? "" };
      const gouts = scoreGouts(ref, notes)?.score ?? null;
      const replay = scoreRejouabilite(ref, vus)?.score ?? null;
      const crit = [gouts, rating * 2, replay].filter((x): x is number => x !== null);
      const indice = Math.round((crit.reduce((a, x) => a + x, 0) / crit.length) * 10) / 10;
      return { tmdbId: f.tmdb_id, filmId: f.id, title: f.title, year: f.year ?? 0, posterPath: f.poster_path, rating, gouts, replay, indice };
    })
    .sort((a, b) => b.indice - a.indice)
    .slice(0, n);
}
