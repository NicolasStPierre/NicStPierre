import type { Disc } from "./types";
import { indexRejouabilite } from "./replay-index";
import { annee, duree, nombre } from "./format";

/** Générateur pseudo-aléatoire à graine : mêmes entrées, même tirage. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Règle : un film vu pendant l'année en cours n'est jamais suggéré. Les années précédentes, oui (revoyure). */
/** Un disque acheté il y a moins de 90 jours est proposé même si le film a été vu cette année (vu en numérique, on veut le voir sur le disque). */
export const recent = (d: Disc, now = Date.now()) => !!d.purchased && now - new Date(d.purchased).getTime() < 90 * 864e5;
export const suggestible = (d: Disc, year: number) => (!(d.watched && annee(d.watched) === year) || recent(d)) && aimeAssez(d);

/** Rejouabilité d'un disque : indice IR (voir replay-index.ts), seulement pour un film déjà vu. */
export const rejouabilite = (d: Disc, all: Disc[]) => (d.seen ? indexRejouabilite(d, all).IR : 0);
const SEUIL = 7;

export interface Row { title: string; films: Disc[] }
type Template = (pool: Disc[], all: Disc[], rand: () => number, year: number) => Row | null;

const pick = <T,>(l: T[], rand: () => number) => l[Math.floor(rand() * l.length)];

const TEMPLATES: Template[] = [
  (pool, all, rand) => {
    const loved = all.filter((d) => (d.rating ?? 0) >= 4.5);
    if (!loved.length) return null;
    const ref = pick(loved, rand);
    const films = pool.filter((d) => d.id !== ref.id && (d.director === ref.director || d.genres.some((g) => ref.genres.includes(g))));
    return { title: `Parce que tu as adoré ${ref.title}`, films };
  },
  (pool) => ({ title: "Ce soir, moins de 2 h", films: pool.filter((d) => d.runtime < 120) }),
  (pool, all) => ({
    title: "À revoir sans se lasser",
    films: pool.filter((d) => rejouabilite(d, all) >= SEUIL).sort((a, b) => rejouabilite(b, all) - rejouabilite(a, all)).slice(0, 12),
  }),
  (pool, _a, _r, year) => ({
    title: "Pas revus depuis 2 ans",
    films: pool.filter((d) => d.watched && annee(d.watched) <= year - 2),
  }),
  (pool) => ({ title: "Dans ta pile, pas encore vus", films: pool.filter((d) => !d.seen || d.compilation.some((c) => !c.seen)) }),
  (pool, _a, rand) => {
    const dirs = [...new Set(pool.map((d) => d.director))].filter((n) => pool.filter((d) => d.director === n).length >= 3);
    if (!dirs.length) return null;
    const dir = pick(dirs, rand);
    return { title: `Tout ${dir}`, films: pool.filter((d) => d.director === dir) };
  },
  (pool) => ({ title: "Tes 5 étoiles Letterboxd", films: pool.filter((d) => d.rating === 5) }),
  (pool) => ({ title: "Pour une nuit de pluie", films: pool.filter((d) => d.moods.includes("pluie")) }),
  (pool) => ({ title: "Ajoutés récemment", films: [...pool].sort((a, b) => b.purchased.localeCompare(a.purchased)).slice(0, 8) }),
  (pool) => ({ title: "Ça tape fort", films: pool.filter((d) => d.moods.includes("adrénaline")) }),
  (pool) => ({ title: "Pour réfléchir après", films: pool.filter((d) => d.moods.includes("cerveau")) }),
  (pool) => ({ title: "Les grands classiques", films: pool.filter((d) => d.year < 1996) }),
];

const REJOUABLE = 2;

/** Quatre rangées tirées au hasard parmi les modèles, sans doublon, avec au moins 3 films chacune. */
export function buildRows(all: Disc[], seed: number, year: number, count = 4): Row[] {
  const rand = rng(seed);
  const pool = all.filter((d) => suggestible(d, year));
  const rows: Row[] = [];
  // la rangée de rejouabilité est toujours tentée en premier
  for (const t of [TEMPLATES[REJOUABLE], ...shuffle(TEMPLATES.filter((_, i) => i !== REJOUABLE), rand)]) {
    const r = t(pool, all, rand, year);
    if (r && r.films.length >= 3) rows.push({ ...r, films: shuffle(r.films, rand).slice(0, 10) });
    if (rows.length === count) break;
  }
  return rows;
}

export interface Hero { disc: Disc; line: string; meta: string }

function accroche(d: Disc, year: number): string {
  if (recent(d) && d.seen) return "Tu viens de l'acheter. C'est le moment de le voir sur disque.";
  if (d.seen && (d.rating ?? 0) >= 5) return "Tu lui avais donné 5 étoiles. Il se revoit autrement.";
  if (d.watched) return `Tu ne l'as pas revu depuis ${annee(d.watched)}. Il attend une revoyure.`;
  if (d.seen) return "Tu l'as déjà vu. Il attend une revoyure.";
  if (d.moods.includes("pluie")) return "Néons et silence, la recette que tu aimes.";
  if (d.moods.includes("adrénaline")) return "Deux heures sans respirer. Il dort dans ta pile.";
  return `Dans ta pile depuis ${annee(d.purchased)}. C'est peut-être ce soir.`;
}

/** Suggestions pour la grande affiche, dans un ordre tiré au hasard. */
export function heroes(all: Disc[], seed: number, year: number): Hero[] {
  const rand = rng(seed + 7919);
  const mel = shuffle(all.filter((d) => suggestible(d, year)), rand);
  // les films très rejouables passent en premier, le tirage reste aléatoire à l'intérieur de chaque groupe
  const poids = (d: Disc) => Number(recent(d) && d.purchased >= new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10)) * 2 + Number(rejouabilite(d, all) >= SEUIL);
  mel.sort((a, b) => poids(b) - poids(a));
  return mel.map((disc) => ({
    disc,
    line: accroche(disc, year),
    meta: [disc.format, disc.year, duree(disc.runtime), disc.rating ? `Ta note ★ ${nombre(disc.rating, 1)}` : disc.seen ? "Déjà vu" : "Pas encore vu"].join(" · "),
  }));
}

/** Un tuile par film : un disque compilation (Mission: Impossible, Dune 1 et 2…) donne une tuile pour chacun de ses films.
 *  Toutes pointent vers la fiche du disque. */
export function parFilm(discs: Disc[]): Disc[] {
  return discs.flatMap((d) => [
    d,
    ...d.compilation.map((c): Disc => ({
      ...d, filmId: c.filmId, title: c.title, year: c.year, runtime: c.runtime, director: c.director, genres: c.genres,
      moods: d.moods, posterPath: c.posterPath, backdropPath: c.backdropPath, logoPath: c.logoPath, synopsis: undefined,
      rating: c.rating, views: c.views, seen: c.seen, watched: c.watched, compilation: [],
    })),
  ]);
}

/** Un film qu'on a vu et peu aimé n'est pas une bonne idée de revoyure. */
export const aimeAssez = (d: Disc) => !d.seen || d.rating === null || d.rating >= 3.5;
