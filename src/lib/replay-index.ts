import type { Disc } from "./types";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Confort du genre : les genres qu'on revoit volontiers montent, les genres éprouvants descendent. */
const GENRE: Record<string, number> = {
  Comédie: 7.5, Animation: 8, Aventure: 7.5, Familial: 8, Fantastique: 7, "Science-Fiction": 7, Action: 7, Musique: 7,
  Romance: 6.5, Policier: 6.5, Thriller: 6, Mystère: 6, Western: 6, Histoire: 5, Drame: 5.5, Guerre: 4.5, Horreur: 5, Documentaire: 4.5,
};
/** Facilité de revoir à plusieurs. */
const SOCIAL: Record<string, number> = {
  Comédie: 9, Animation: 9, Familial: 9, Aventure: 8, Action: 8, "Science-Fiction": 7, Fantastique: 7.5, Musique: 7.5,
  Romance: 6, Policier: 6, Thriller: 5.5, Drame: 4.5, Horreur: 4.5, Guerre: 4, Documentaire: 4, Histoire: 4,
};
const moyenne = (l: number[], defaut: number) => (l.length ? l.reduce((a, x) => a + x, 0) / l.length : defaut);

export interface IndexRejouabilite { IR: number; estimatedWatches: number; breakdown: { A: number; D: number; S: number; C: number } }

/** Indice de rejouabilité 0-10 d'un disque. `autres` = le reste de la collection, pour mesurer l'affinité (réalisateur, genres aimés). */
export function indexRejouabilite(d: Disc, autres: Disc[]): IndexRejouabilite {
  // A : attachement / confort
  const base = moyenne(d.genres.map((g) => GENRE[g]).filter((x): x is number => x !== undefined), 6);
  const aimes = autres.filter((o) => o.id !== d.id && (o.rating ?? 0) >= 4);
  const memeReal = d.director && aimes.some((o) => o.director === d.director) ? 1.5 : 0;
  const genresAimes = d.genres.some((g) => aimes.filter((o) => o.genres.includes(g)).length >= 3) ? 0.5 : 0;
  const revoyures = Math.min(Math.max(d.views - 1, 0), 3) * 0.5; // déjà revu = preuve d'attachement
  const A = clamp(base + memeReal + genresAimes + revoyures, 0, 10);
  // D : densité / qualité (ta note si vue, sinon neutre) + bonus format premium
  const qualite = d.rating !== null ? d.rating * 2 : 6;
  const premium = d.format === "4K UHD" || /atmos|dts:?x|truehd/i.test(d.sound) ? 3 : 1.5;
  const D = clamp(qualite * 0.7 + premium, 0, 10);
  // S : facilité à partager
  const S = moyenne(d.genres.map((g) => SOCIAL[g]).filter((x): x is number => x !== undefined), 6);
  // C : plus c'est court, plus on le revoit
  const C = clamp(10 - (d.runtime - 90) / 20, 2, 10);
  const IR = 0.35 * A + 0.3 * D + 0.2 * S + 0.15 * C;
  return {
    IR: Math.round(IR * 10) / 10,
    estimatedWatches: Math.round((1 + 0.06 * IR * IR) * 10) / 10,
    breakdown: { A, D, S, C },
  };
}
