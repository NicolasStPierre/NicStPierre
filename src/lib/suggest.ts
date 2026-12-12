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

/** Un disque acheté il y a moins de 90 jours est proposé même si le film a été vu cette année (vu en numérique, on veut le voir sur le disque). */
export const recent = (d: Disc, now = Date.now()) => !!d.purchased && now - new Date(d.purchased).getTime() < 90 * 864e5;
/** Règle : un film vu pendant l'année en cours n'est jamais suggéré, sauf un achat récent. Un film peu aimé n'est pas proposé en revoyure. */
export const suggestible = (d: Disc, year: number) => (!(d.watched && annee(d.watched) === year) || recent(d)) && aimeAssez(d);

/** Rejouabilité d'un disque : indice IR (voir replay-index.ts), seulement pour un film déjà vu. */
export const rejouabilite = (d: Disc, all: Disc[]) => (d.seen ? indexRejouabilite(d, all).IR : 0);
const SEUIL = 7;
const jours = (iso: string, now: number) => (now - new Date(iso).getTime()) / 864e5;

export interface Row { title: string; films: Disc[] }
export interface Options { invite?: boolean; now?: number }

/** Score d'un film pour ce soir, à la manière d'un moteur de recommandation : achat récent, pile à voir, rejouabilité, note, temps écoulé, durée adaptée au moment. */
export function score(d: Disc, all: Disc[], now: number): number {
  const date = new Date(now);
  const semaine = date.getDay() >= 1 && date.getDay() <= 4;
  let s = 0;
  if (d.purchased) {
    const j = jours(d.purchased, now);
    if (j <= 45) s += 3; else if (j <= 90) s += 1.5;
  }
  if (!d.seen) s += 2 + Math.min(d.purchased ? jours(d.purchased, now) / 60 : 0, 2); // dort dans la pile
  else {
    s += (rejouabilite(d, all) / 10) * 3;
    if (d.rating !== null) s += Math.max(d.rating - 3.5, 0);
    if (d.watched) s += Math.min(jours(d.watched, now) / 365, 2);
  }
  if (semaine && d.runtime && d.runtime < 120) s += 1;
  if (!semaine && d.runtime >= 130) s += 0.5;
  return s;
}

type Candidate = { title: string; films: Disc[]; bonus?: number; tri?: "score" | "ordre" };
type Template = (pool: Disc[], all: Disc[], rand: () => number, year: number, now: number) => Candidate | null;

const pick = <T,>(l: T[], rand: () => number) => l[Math.floor(rand() * l.length)];

const TEMPLATES: Template[] = [
  (pool, _a, _r, _y, now) => ({ title: "Ajoutés récemment", films: pool.filter((d) => d.purchased && jours(d.purchased, now) <= 90).sort((a, b) => b.purchased.localeCompare(a.purchased)), bonus: 1.5, tri: "ordre" }),
  (pool) => ({ title: "Dans ta pile, pas encore vus", films: pool.filter((d) => !d.seen), bonus: 1 }),
  (pool, all) => ({ title: "À revoir sans se lasser", films: pool.filter((d) => rejouabilite(d, all) >= SEUIL), bonus: 0.5 }),
  (pool, _a, _r, _y, now) => ({ title: "Ce soir, moins de 2 h", films: pool.filter((d) => d.runtime > 0 && d.runtime < 120), bonus: [1, 2, 3, 4].includes(new Date(now).getDay()) ? 1 : 0 }),
  (pool, all, rand) => {
    const loved = all.filter((d) => (d.rating ?? 0) >= 4.5);
    if (!loved.length) return null;
    const ref = pick(loved, rand);
    const films = pool.filter((d) => d.filmId !== ref.filmId && (d.director === ref.director || d.genres.some((g) => ref.genres.includes(g))));
    return { title: `Parce que tu as adoré ${ref.title}`, films, bonus: 0.5 };
  },
  (pool, _a, _r, year) => ({ title: "Pas revus depuis 2 ans", films: pool.filter((d) => d.watched && annee(d.watched) <= year - 2) }),
  (pool, _a, rand) => {
    const dirs = [...new Set(pool.map((d) => d.director))].filter((n) => n && pool.filter((d) => d.director === n).length >= 3);
    if (!dirs.length) return null;
    const dir = pick(dirs, rand);
    return { title: `Tout ${dir}`, films: pool.filter((d) => d.director === dir) };
  },
  (pool) => ({ title: "Tes 5 étoiles Letterboxd", films: pool.filter((d) => d.rating === 5) }),
  (pool) => ({ title: "Pour une nuit de pluie", films: pool.filter((d) => d.moods.includes("pluie")) }),
  (pool) => ({ title: "Ça tape fort", films: pool.filter((d) => d.moods.includes("adrénaline")) }),
  (pool) => ({ title: "Pour réfléchir après", films: pool.filter((d) => d.moods.includes("cerveau")) }),
  (pool) => ({ title: "Les grands classiques", films: pool.filter((d) => d.year > 0 && d.year < 1996) }),
];

/** Rangées du profil invité : le catalogue, sans rien de personnel. */
const TEMPLATES_INVITE: Template[] = [
  (pool) => ({ title: "Ajoutés récemment", films: pool.slice(0, 10), tri: "ordre", bonus: 2 }), // pool arrive déjà trié par date d'achat
  (pool) => ({ title: "En 4K UHD", films: pool.filter((d) => d.format === "4K UHD"), bonus: 1 }),
  (pool) => ({ title: "Ce soir, moins de 2 h", films: pool.filter((d) => d.runtime > 0 && d.runtime < 120) }),
  (pool) => ({ title: "Les grands classiques", films: pool.filter((d) => d.year > 0 && d.year < 1996) }),
  (pool) => ({ title: "Pour une nuit de pluie", films: pool.filter((d) => d.moods.includes("pluie")) }),
  (pool) => ({ title: "Ça tape fort", films: pool.filter((d) => d.moods.includes("adrénaline")) }),
  (pool) => ({ title: "Pour réfléchir après", films: pool.filter((d) => d.moods.includes("cerveau")) }),
  (pool) => ({ title: "Pour rire ou se détendre", films: pool.filter((d) => d.moods.includes("douceur")) }),
  (pool, _a, rand) => {
    const dirs = [...new Set(pool.map((d) => d.director))].filter((n) => n && pool.filter((d) => d.director === n).length >= 2);
    if (!dirs.length) return null;
    const dir = pick(dirs, rand);
    return { title: `Tout ${dir}`, films: pool.filter((d) => d.director === dir) };
  },
];

/** Les rangées sont classées par pertinence (et non tirées au sort), sans film en double d'une rangée à l'autre. Un peu de hasard garde la découverte vivante. */
export function buildRows(all: Disc[], seed: number, year: number, count = 4, opt: Options = {}): Row[] {
  const now = opt.now ?? Date.now();
  const rand = rng(seed);
  const pool = opt.invite ? [...all] : all.filter((d) => suggestible(d, year));
  const bruit = new Map(pool.map((d) => [d.filmId, rand() * 0.8]));
  const val = (d: Disc) => (opt.invite ? 0 : score(d, all, now)) + (bruit.get(d.filmId) ?? 0);
  const candidats = (opt.invite ? TEMPLATES_INVITE : TEMPLATES).flatMap((t) => {
    const c = t(pool, all, rand, year, now);
    if (!c || c.films.length < 3) return [];
    const films = c.tri === "ordre" ? c.films : [...c.films].sort((a, b) => val(b) - val(a));
    const top = films.slice(0, 5).reduce((a, d) => a + val(d), 0) / Math.min(5, films.length);
    return [{ title: c.title, films, rang: top + (c.bonus ?? 0) + rand() * 0.5 }];
  });
  candidats.sort((a, b) => b.rang - a.rang);
  const vus = new Set<string>();
  const rows: Row[] = [];
  for (const c of candidats) {
    const films = c.films.filter((d) => !vus.has(d.filmId)).slice(0, 10);
    if (films.length < 3) continue;
    films.forEach((d) => vus.add(d.filmId));
    rows.push({ title: c.title, films });
    if (rows.length === count) break;
  }
  return rows;
}

export interface Hero { disc: Disc; line: string; meta: string }

function accroche(d: Disc, invite: boolean): string {
  if (invite) return d.synopsis ? d.synopsis.split(/(?<=[.!?])\s/)[0] : `${d.format}, ${d.year}.`;
  if (recent(d) && d.seen) return "Tu viens de l'acheter. C'est le moment de le voir sur disque.";
  if (d.seen && (d.rating ?? 0) >= 5) return "Tu lui avais donné 5 étoiles. Il se revoit autrement.";
  if (d.watched) return `Tu ne l'as pas revu depuis ${annee(d.watched)}. Il attend une revoyure.`;
  if (d.seen) return "Tu l'as déjà vu. Il attend une revoyure.";
  if (d.moods.includes("pluie")) return "Néons et silence, la recette que tu aimes.";
  if (d.moods.includes("adrénaline")) return "Deux heures sans respirer. Il dort dans ta pile.";
  return `Dans ta pile depuis ${annee(d.purchased)}. C'est peut-être ce soir.`;
}

/** Suggestions pour la grande affiche : les meilleurs scores d'abord, avec un peu de hasard. */
export function heroes(all: Disc[], seed: number, year: number, opt: Options = {}): Hero[] {
  const now = opt.now ?? Date.now();
  const rand = rng(seed + 7919);
  const pool = opt.invite ? all : all.filter((d) => suggestible(d, year));
  const val = new Map(pool.map((d) => [d.filmId, (opt.invite ? 0 : score(d, all, now)) + rand() * 1.5]));
  return [...pool].sort((a, b) => (val.get(b.filmId) ?? 0) - (val.get(a.filmId) ?? 0)).map((disc) => ({
    disc,
    line: accroche(disc, !!opt.invite),
    meta: [disc.format, disc.year, duree(disc.runtime), opt.invite ? null : disc.rating ? `Ta note ★ ${nombre(disc.rating, 1)}` : disc.seen ? "Déjà vu" : "Pas encore vu"].filter(Boolean).join(" · "),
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
