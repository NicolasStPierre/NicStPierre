export type Format = "4K UHD" | "Blu-ray" | "DVD";
export type Accent = "O" | "Y" | "B" | "D";

/** Un exemplaire d'un film : sur quel disque, en quel format, et dans quel coffret. */
export interface Copy { discId: string; format: Format; boxTitle: string | null; nbFilms: number }

export interface Disc {
  id: string;
  filmId: string;
  title: string;
  year: number;
  director: string;
  runtime: number; // minutes
  genres: string[];
  moods: string[]; // ex. "pluie", "adrénaline"
  format: Format;
  accent: Accent;
  price: number;
  priceKnown: boolean; // false = prix jamais renseigné (ne compte pas dans les moyennes) ; 0 $ saisi = gratuit, ça compte
  purchased: string; // ISO
  seen: boolean; // au moins une entrée Letterboxd (la date peut être inconnue)
  watched: string | null; // dernier visionnement daté, ISO, vient de Letterboxd
  rating: number | null; // 0,5 à 5, vient de Letterboxd
  compilation: { filmId: string; title: string; year: number; runtime: number; director: string; genres: string[]; posterPath: string | null; backdropPath: string | null; logoPath: string | null; synopsis: string | null; rating: number | null; views: number; dates: string[]; seen: boolean; watched: string | null; pays?: string[]; quebec?: boolean; noel?: boolean; tmdbId?: number; saga?: number | null; sortie?: string | null }[]; // autres films du disque (compilation)
  boxTitle: string | null; // nom du coffret, s'il diffère du titre du film principal
  mainIsBox: boolean; // le « film principal » n'est que le coffret lui-même (pas un film à part)
  serieId?: string; // tuile d'une série : id du coffret
  saisons?: number; // nombre de saisons du coffret (séries)
  copies?: Copy[]; // tuile par film : tous les disques où on le trouve
  views: number; // nombre de visionnements Letterboxd
  dates: string[]; // visionnements datés, du plus ancien au plus récent
  ratio: string;
  hdr: string;
  sound: string;
  subs: string;
  region: string;
  bonus: string;
  synopsis?: string;
  posterPath?: string | null; // TMDB
  backdropPath?: string | null; // TMDB
  logoPath?: string | null; // TMDB (logo du titre)
  pays?: string[]; // pays de production (codes ISO)
  noel?: boolean; // film de Noël (mot-clé TMDB « christmas »)
  quebec?: boolean; // film québécois
  tmdbId?: number;
  saga?: number | null; // identifiant TMDB de la collection (Dune, Alien…)
  sortie?: string | null; // date de sortie (AAAA-MM-JJ), pour les anniversaires
}

export interface WishItem {
  id: string;
  filmId: string;
  tmdbId?: number; // pour reconnaître un film déjà sur la wishlist dans une recherche TMDB
  title: string;
  year: number;
  director: string;
  runtime: number;
  genre: string;
  accent: Accent;
  tastes: number | null;
  opinion: number | null; // null = pas encore vu
  rating: number | null;
  replay: number | null;
  why: string;
  tastesNote: string;
  replayNote: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  logoPath?: string | null;
  genres?: string[];
  overview?: string | null;
}

export interface FeedPost {
  id: string;
  name: string;
  tag: string;
  letter: string;
  accent: Accent | "L";
  time: string;
  text: string;
  jour: string; // AAAA-MM-JJ à Montréal
  jourLabel: string; // « Aujourd'hui », « Hier », « Samedi 13 décembre »
  heure: string; // « 17 h 20 »
  etoiles: string | null; // « ★★★½ »
  note: string | null; // la suite du message (« Il sort de tes suggestions… »)
  gain: { points: number; raisons: string[]; salle?: boolean } | null; // ce que ce visionnement a rapporté (ou coûté)
  film: { filmId: string; title: string; sub: string; accent: Accent; posterPath?: string | null; backdropPath?: string | null; discId?: string; wishId?: string } | null;
}

export interface Settings { gastonMonthly: number; netflixMonthly: number; letterboxdRssUrl: string | null; resalePct: number; viewsFactor: number; playerPrice: number; playerMonths: number }

/** Coffret de série : une ligne par coffret acheté, avec les saisons qu'il contient et celles qu'on a vues (cochées à la main). */
export interface Serie {
  id: string; tmdbId: number; title: string; creator: string; firstYear: number | null; lastYear: number | null; overview: string;
  genres: string[]; posterPath: string | null; backdropPath: string | null; logoPath: string | null; accent: Accent;
  seasons: { n: number; episodes: number; year: number | null; minutes: number }[]; // toutes les saisons de la série
  owned: number[]; // saisons contenues dans le coffret
  seen: number[]; // saisons vues
  seenDates: Record<string, string>; // jour (Montréal) où chaque saison a été terminée : { "1": "2026-12-19" }
  format: Format; discsCount: number; price: number; priceKnown: boolean; purchased: string; ratio: string;
}
