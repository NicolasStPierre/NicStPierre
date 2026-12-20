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
  countries?: string[]; // pays de production (codes ISO : CA, US, FR…)
  noel?: boolean; // film de Noël (mot-clé TMDB « christmas »)
  quebec?: boolean; // film québécois : production canadienne en français, ou réalisateur né au Québec
  sortie?: string | null; // date de sortie (AAAA-MM-JJ)
  saga?: { id: number; nom: string } | null; // collection TMDB (Dune, Alien…) à laquelle le film appartient
}

export interface SaisonTmdb { n: number; episodes: number; year: number | null; minutes: number }

/** Fiche complète d'une série TMDB. */
export interface TmdbSerie {
  tmdbId: number; title: string; year: number | null; posterPath: string | null; backdropPath: string | null;
  creator: string | null; firstYear: number | null; lastYear: number | null; overview: string | null; genres: string[]; logoPath: string | null;
  seasons: SaisonTmdb[];
}
