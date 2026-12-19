import { moodsOf } from "./mappers";
import type { Disc, Serie } from "./types";
import { indexRejouabilite } from "./replay-index";
import { nbFilms } from "./stats";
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

type Candidate = { title: string; films: Disc[]; bonus?: number; tri?: "score" | "ordre"; chevauche?: boolean };
type Template = (pool: Disc[], all: Disc[], rand: () => number, year: number, now: number) => Candidate | null;

const pick = <T,>(l: T[], rand: () => number) => l[Math.floor(rand() * l.length)];

/** Titres des rangées par genre TMDB (les films qui portent vraiment ce genre, rien d'autre). */
export const GENRES: Record<string, string> = {
  Action: "Action", Aventure: "Aventure", Animation: "Animation", Comédie: "Comédies", Crime: "Policiers et crimes", Drame: "Drames",
  Familial: "Pour toute la famille", Fantastique: "Fantastique", Histoire: "Films d'époque", Horreur: "Horreur", Musique: "Musique",
  Mystère: "Mystère", Romance: "Romance", "Science-Fiction": "Science-fiction", Thriller: "Thrillers", Guerre: "Films de guerre", Western: "Westerns", Documentaire: "Documentaires",
};
const decennie = (y: number) => (y >= 2020 ? "Depuis 2020" : y >= 2010 ? "Années 2010" : y >= 2000 ? "Années 2000" : y >= 1990 ? "Années 90" : y >= 1980 ? "Années 80" : y > 0 ? "Avant 1980" : "");

/** Rangées de catégories : chaque film y est parce qu'il correspond vraiment au critère annoncé dans le titre. */
const CATEGORIES: Template[] = [
  ...Object.keys(GENRES).map((g): Template => (pool) => ({ title: GENRES[g], films: pool.filter((d) => d.genres.includes(g)), chevauche: true })),
  ...["Depuis 2020", "Années 2010", "Années 2000", "Années 90", "Années 80", "Avant 1980"].map((t): Template => (pool) => ({ title: t, films: pool.filter((d) => decennie(d.year) === t), chevauche: true })),
  (pool) => ({ title: "Courts, moins de 1 h 40", films: pool.filter((d) => d.runtime > 0 && d.runtime < 100), chevauche: true }),
  (pool) => ({ title: "Longs métrages, plus de 2 h 30", films: pool.filter((d) => d.runtime >= 150), chevauche: true }),
  (pool) => ({ title: "Séries de ta collection", films: pool.filter((d) => !!d.serieId), chevauche: true, bonus: 0.3 }),
  (pool) => ({ title: "En 4K UHD", films: pool.filter((d) => (d.copies ?? [d]).some((c) => c.format === "4K UHD")), chevauche: true }),
  (pool) => {
    return { title: "Sagas et compilations", films: pool.filter((d) => (d.copies ?? []).some((c) => c.nbFilms > 1)), chevauche: true, bonus: 0.5 };
  },
  (pool, _a, rand) => {
    const dirs = [...new Set(pool.map((d) => d.director))].filter((n) => n && pool.filter((d) => d.director === n).length >= 2);
    if (!dirs.length) return null;
    const dir = pick(dirs, rand);
    return { title: `Tout ${dir}`, films: pool.filter((d) => d.director === dir), chevauche: true };
  },
];

const TEMPLATES: Template[] = [
  (pool, _a, _r, _y, now) => ({ title: "Ajoutés récemment", films: pool.filter((d) => d.purchased && jours(d.purchased, now) <= 90).sort((a, b) => b.purchased.localeCompare(a.purchased)), bonus: 1.5, tri: "ordre" }),
  (pool) => ({ title: "Dans ta pile, pas encore vus", films: pool.filter((d) => !d.seen), bonus: 1 }),
  (pool, all) => ({ title: "À revoir sans se lasser", films: pool.filter((d) => rejouabilite(d, all) >= SEUIL), bonus: 0.5 }),
  (pool, _a, _r, _y, now) => ({ title: "Ce soir, moins de 2 h", films: pool.filter((d) => d.runtime > 0 && d.runtime < 120), bonus: [1, 2, 3, 4].includes(new Date(now).getDay()) ? 1 : 0, chevauche: true }),
  (pool, all, rand) => {
    const loved = all.filter((d) => (d.rating ?? 0) >= 4.5);
    if (!loved.length) return null;
    const ref = pick(loved, rand);
    const films = pool.filter((d) => d.filmId !== ref.filmId && (d.director === ref.director || d.genres.some((g) => ref.genres.includes(g))));
    return { title: `Parce que tu as adoré ${ref.title}`, films, bonus: 0.5 };
  },
  (pool, _a, _r, year) => ({ title: "Pas revus depuis 2 ans", films: pool.filter((d) => d.watched && annee(d.watched) <= year - 2) }),
  (pool) => ({ title: "Tes 5 étoiles Letterboxd", films: pool.filter((d) => d.rating === 5), chevauche: true }),
  ...CATEGORIES,
];

/** Rangées du profil invité : le catalogue, sans rien de personnel. */
const TEMPLATES_INVITE: Template[] = [
  (pool) => ({ title: "Ajoutés récemment", films: pool.slice(0, 10), tri: "ordre", bonus: 2 }), // pool arrive déjà trié par date d'achat
  ...CATEGORIES,
];

/** Les rangées sont classées par pertinence (et non tirées au sort), sans film en double d'une rangée à l'autre. Un peu de hasard garde la découverte vivante. */
export function buildRows(all: Disc[], seed: number, year: number, count = 9, opt: Options = {}): Row[] {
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
    return [{ title: c.title, films, chevauche: !!c.chevauche, rang: top + (c.bonus ?? 0) + rand() * 0.5 }];
  });
  candidats.sort((a, b) => b.rang - a.rang);
  const vus = new Map<string, number>(); // un film paraît au plus dans deux rangées
  const rows: Row[] = [];
  for (const c of candidats) {
    const films = c.films.filter((d) => (vus.get(d.filmId) ?? 0) < (c.chevauche ? 2 : 1)).slice(0, 12);
    if (films.length < 3) continue;
    films.forEach((d) => vus.set(d.filmId, (vus.get(d.filmId) ?? 0) + 1));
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
  if (d.serieId) return `${d.saisons} saison${(d.saisons ?? 0) > 1 ? "s" : ""} qui t'attendent. Une série pour plusieurs soirées.`;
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
  const classes = [...pool].sort((a, b) => (val.get(b.filmId) ?? 0) - (val.get(a.filmId) ?? 0));
  // Un seul film peut avoir un score bien plus haut que les autres et sortir à chaque visite : on tire donc au sort parmi les 15 meilleurs.
  const ordre = opt.invite ? classes : [...shuffle(classes.slice(0, 15), rand), ...classes.slice(15)];
  return ordre.map((disc) => ({
    disc,
    line: accroche(disc, !!opt.invite),
    meta: [formatsDe(disc).join(" et "), disc.year, disc.runtime ? duree(disc.runtime) : null, opt.invite ? null : disc.serieId ? `Série · ${disc.saisons} saison${(disc.saisons ?? 0) > 1 ? "s" : ""}` : disc.rating ? `Ta note ★ ${nombre(disc.rating, 1)}` : disc.seen ? "Déjà vu" : "Pas encore vu"].filter(Boolean).join(" · "),
  }));
}

/** Une tuile par film, même s'il est sur plusieurs disques (Dune en 4K et en Blu-ray) ou dans un coffret.
 *  La tuile garde les `copies` : où le trouver, en quel format, dans quel coffret. Le coffret lui-même n'est pas un film. */
export function parFilm(discs: Disc[]): Disc[] {
  const tuiles = new Map<string, Disc>();
  const rang = (f: Disc["format"]) => (f === "4K UHD" ? 0 : f === "Blu-ray" ? 1 : 2);
  const ajouter = (t: Disc, d: Disc) => {
    const copie = { discId: d.id, format: d.format, boxTitle: d.compilation.length > 0 ? (d.boxTitle ?? d.title) : null, nbFilms: nbFilms(d) };
    const ex = tuiles.get(t.filmId);
    if (!ex) return tuiles.set(t.filmId, { ...t, copies: [copie] });
    const copies = [...(ex.copies ?? []), copie].sort((a, b) => rang(a.format) - rang(b.format));
    // la tuile prend le meilleur format et la fiche la plus riche
    tuiles.set(t.filmId, { ...ex, copies, format: copies[0].format, posterPath: ex.posterPath ?? t.posterPath, backdropPath: ex.backdropPath ?? t.backdropPath, logoPath: ex.logoPath ?? t.logoPath, synopsis: ex.synopsis ?? t.synopsis });
  };
  for (const d of discs) {
    if (!d.mainIsBox) ajouter(d, d);
    for (const c of d.compilation) {
      ajouter({
        ...d, filmId: c.filmId, title: c.title, year: c.year, runtime: c.runtime, director: c.director, genres: c.genres,
        posterPath: c.posterPath, backdropPath: c.backdropPath, logoPath: c.logoPath, synopsis: c.synopsis ?? undefined,
        rating: c.rating, views: c.views, dates: c.dates, seen: c.seen, watched: c.watched, compilation: [], pays: c.pays ?? [], quebec: c.quebec ?? false, tmdbId: c.tmdbId, saga: c.saga ?? null, sortie: c.sortie ?? null,
      }, d);
    }
  }
  return [...tuiles.values()];
}

/** Formats où on possède le film, du meilleur au moins bon : ["4K UHD", "Blu-ray"]. */
export const formatsDe = (d: Disc): Disc["format"][] => [...new Set((d.copies ?? [{ format: d.format }]).map((c) => c.format))];

/** Une série se présente comme une tuile : même rangées, même suggestions (« vue » = toutes les saisons du coffret cochées). */
export function serieEnTuile(s: Serie): Disc {
  const toutVu = s.owned.length > 0 && s.owned.every((n) => s.seen.includes(n));
  return {
    id: s.id, filmId: s.id, serieId: s.id, saisons: s.owned.length, title: s.title, year: s.firstYear ?? 0, director: s.creator,
    runtime: 0, genres: s.genres, moods: moodsOf(s.genres), format: s.format, accent: s.accent, price: s.price, priceKnown: s.priceKnown,
    purchased: s.purchased, seen: toutVu, watched: null, rating: null, views: 0, dates: [], compilation: [], boxTitle: null, mainIsBox: false,
    ratio: s.ratio, hdr: "", sound: "", subs: "", region: "", bonus: "", synopsis: s.overview, posterPath: s.posterPath, backdropPath: s.backdropPath, logoPath: s.logoPath,
    copies: [{ discId: s.id, format: s.format, boxTitle: null, nbFilms: 1 }],
  };
}

/** Où mène une tuile : la fiche du film ou celle de la série. */
export const lien = (t: Disc) => (t.serieId ? `/serie/${t.serieId}` : `/film/${t.filmId}`);

/** Un film qu'on a vu et peu aimé n'est pas une bonne idée de revoyure. */
export const aimeAssez = (d: Disc) => !d.seen || d.rating === null || d.rating >= 3.5;
