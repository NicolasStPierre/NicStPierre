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
