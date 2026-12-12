/** Résultat de recherche TMDB (utilisable côté client). */
export interface TmdbHit {
  tmdbId: number;
  title: string;
  originalTitle: string;
  year: number | null;
  posterPath: string | null;
  backdropPath: string | null;
}

/** Fiche complète d'un film TMDB. */
export interface TmdbFilm extends TmdbHit {
  runtime: number | null;
  director: string | null;
  genres: string[];
  overview: string | null;
  logoPath: string | null;
}
