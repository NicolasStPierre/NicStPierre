import { nombre } from "./format";

export interface NoteFilm { filmId: string; rating: number; genres: string[]; director: string }
export interface CibleFilm { filmId: string; genres: string[]; director: string }

const K_GENRE = 1;
const K_REAL = 0.5;
const MIN_NOTES = 5;

const dirs = (d: string) => d.split(/,|&| et /).map((x) => x.trim().toLowerCase()).filter(Boolean);
const moy = (l: number[]) => l.reduce((a, x) => a + x, 0) / l.length;

/** Goûts /10 : affinité de Nicolas (notes Letterboxd) avec les genres et le réalisateur du film. null si trop peu de notes. */
export function scoreGouts(cible: CibleFilm, notes: NoteFilm[]): { score: number; note: string } | null {
  const n = notes.filter((x) => x.filmId !== cible.filmId);
  if (n.length < MIN_NOTES) return null;
  const m = moy(n.map((x) => x.rating));
  const aff = (l: number[], k: number) => (l.reduce((a, x) => a + x, 0) + k * m) / (l.length + k);

  const genres = cible.genres.slice(0, 3).map((g) => ({ g, l: n.filter((x) => x.genres.includes(g)).map((x) => x.rating) })).filter((x) => x.l.length > 0);
  const affGenre = genres.length ? moy(genres.map((x) => aff(x.l, K_GENRE))) : m;

  const dc = dirs(cible.director);
  const lr = dc.length ? n.filter((x) => dirs(x.director).some((d) => dc.includes(d))).map((x) => x.rating) : [];
  const combine = lr.length ? 0.6 * affGenre + 0.4 * aff(lr, K_REAL) : affGenre;

  const score = Math.round(Math.min(10, Math.max(0, combine * 2)) * 10) / 10;
  const parts: string[] = [];
  const g = [...genres].sort((a, b) => b.l.length - a.l.length)[0];
  if (g) parts.push(`${g.g} : ${nombre(moy(g.l), 1)} sur 5 en moyenne (${g.l.length} film${g.l.length > 1 ? "s" : ""})`);
  if (lr.length) parts.push(`${cible.director} : ${nombre(moy(lr), 1)} sur 5 (${lr.length} film${lr.length > 1 ? "s" : ""})`);
  if (!parts.length) parts.push(`aucun film noté dans ces genres, on part de ta moyenne (${nombre(m, 1)} sur 5)`);
  return { score, note: `D'après tes notes Letterboxd — ${parts.join(" ; ")}.` };
}

export interface VueFilm { filmId: string; genres: string[]; director: string; vues: number; rating?: number | null }

/** Poids d'un revisionnage selon la note : 4 étoiles et plus = 1, 3 = 0,6, 1,5 et moins = 0. Non noté = 0,6 (on ne sait pas). */
const qualite = (r: number | null | undefined) => (r === null || r === undefined ? 0.6 : Math.min(1, Math.max(0, (r - 1.5) / 2.5)));
const revu = (x: VueFilm) => (x.vues > 1 ? qualite(x.rating) : 0);

const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return A.size + B.size - inter === 0 ? 0 : inter / (A.size + B.size - inter);
};

/**
 * Rejouabilité /10, sans IA : (1) combien de fois tu as déjà vu CE film, pondéré par ta note, (2) à quel point tu revois (et aimes) les films SIMILAIRES
 * (genres en commun, même réalisateur). Les deux se combinent (60 / 40) si tu as déjà vu le film, sinon seule la 2e compte.
 */
export function scoreRejouabilite(cible: CibleFilm, vus: VueFilm[]): { score: number; note: string } | null {
  const autres = vus.filter((x) => x.filmId !== cible.filmId);
  if (autres.length < MIN_NOTES) return null;
  const base = autres.reduce((a, x) => a + revu(x), 0) / autres.length; // part des films que tu revois (et aimes), en général
  const dc = dirs(cible.director);
  const sim = autres
    .map((x) => ({ x, s: Math.min(1, jaccard(cible.genres, x.genres) + (dc.length && dirs(x.director).some((d) => dc.includes(d)) ? 0.5 : 0)) }))
    .filter((y) => y.s >= 0.3);
  const poids = sim.reduce((a, y) => a + y.s, 0);
  const tauxSim = (sim.reduce((a, y) => a + y.s * revu(y.x), 0) + 2 * base) / (poids + 2); // lissé vers ta moyenne
  const similaires = Math.round(Math.min(10, Math.max(0, 5 + ((tauxSim - base) / 0.25) * 5)) * 10) / 10;
  const revus = sim.filter((y) => revu(y.x) >= 0.5).length;

  const moi = vus.find((x) => x.filmId === cible.filmId);
  const propres = moi?.vues ?? 0;
  const parts: string[] = [];
  let score = similaires;
  if (propres > 0) {
    const ceFilm = Math.min(10, 4 + 2 * propres) * (0.2 + 0.8 * qualite(moi?.rating)); // 1 vue = 6, 2 = 8, 3+ = 10, pondéré par ta note
    score = 0.6 * ceFilm + 0.4 * similaires;
    parts.push(`tu l'as vu ${propres} fois${moi?.rating != null ? ` (note : ${nombre(moi.rating, 1)} sur 5)` : ""}`);
  }
  parts.push(sim.length ? `${sim.length} film${sim.length > 1 ? "s" : ""} similaire${sim.length > 1 ? "s" : ""} vu${sim.length > 1 ? "s" : ""}, dont ${revus} revu${revus > 1 ? "s" : ""}` : "aucun film similaire vu pour l'instant");
  return { score: Math.round(Math.min(10, Math.max(0, score)) * 10) / 10, note: `${parts.join(" ; ")}.`.replace(/^./, (c) => c.toUpperCase()) };
}
