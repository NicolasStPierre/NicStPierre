import { rng, shuffle } from "./suggest";
import type { Disc } from "./types";

/** Spéciaux du jour : de petites promotions qui changent chaque jour pour pousser à regarder ses disques.
 *  Il y en a toujours au moins un, parfois deux ou trois, et une grosse promo de temps en temps.
 *  Le tirage dépend seulement de la date (et de ta collection à cette date) : même jour, mêmes spéciaux, rien à stocker.
 *  Comme les points sont recalculés à partir du journal Letterboxd, un spécial s'applique aussi à un film vu un jour de promo. */

const JOUR = 864e5;
const PTS_OUBLIE_JOURS = 180;

export type Critere = "genre" | "format" | "decennie" | "realisateur" | "court" | "long" | "oublie" | "coffret" | "classique" | "decouverte";

export type Effet =
  | { t: "film"; filmId: string; x?: number; plus?: number; fixe?: number } // un film précis
  | { t: "filtre"; c: Critere; v?: string | number; plus: number } // tous les films qui répondent au critère
  | { t: "mult"; x: number } // tout vaut x fois plus
  | { t: "revoyure"; x: number } // les revoyures valent x fois plus
  | { t: "frais"; x: number } // le bonus « disque neuf » vaut x fois plus
  | { t: "seuil"; films: number; bonus: number } // au moins N films dans la journée : bonus
  | { t: "grace" }; // aucun point perdu pour un film vu ailleurs

export interface Special {
  id: string;
  famille: "film" | "filtre" | "mult" | "seuil" | "revoyure" | "frais" | "grace";
  titre: string; // « Journée 4K »
  court: string; // étiquette pour l'historique : « Journée 4K +3 »
  desc: string;
  rare: boolean;
  effet: Effet;
}

interface Ctx { date: string; pool: Disc[]; nonVus: Disc[]; val: Map<string, number>; rand: () => number }
interface Def { cle: string; poids: number; rare?: boolean; faire: (c: Ctx) => Omit<Special, "id" | "rare"> | null }

const graine = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const choisir = <T,>(l: T[], rand: () => number): T | null => (l.length ? l[Math.floor(rand() * l.length)] : null);
const jourSemaine = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const compter = (l: string[]) => l.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const plusieurs = (m: Map<string, number>, min = 2) => { const l = [...m].filter(([, n]) => n >= min).map(([k]) => k); return l.length ? l : [...m.keys()]; };
const decennieDe = (y: number) => Math.floor(y / 10) * 10;
const formatsDe = (d: Disc) => (d.copies ?? [d]).map((c) => c.format);
const unFilm = (c: Ctx) => choisir(c.nonVus.length ? c.nonVus : c.pool, c.rand);
const valDe = (c: Ctx, d: Disc) => c.val.get(d.filmId) ?? 5;

const DEFS: Def[] = [
  // Un film précis
  { cle: "film-double", poids: 5, faire: (c) => { const f = unFilm(c); if (!f) return null; const v = valDe(c, f); return { famille: "film", titre: `${f.title} double ses points`, court: "Film du jour ×2", desc: `Regarde-le aujourd'hui : ${v} pts deviennent ${v * 2}.`, effet: { t: "film", filmId: f.filmId, x: 2 } }; } },
  { cle: "film-plus3", poids: 5, faire: (c) => { const f = unFilm(c); if (!f) return null; const v = valDe(c, f); return { famille: "film", titre: `${f.title} : +3 pts`, court: "Film du jour +3", desc: `Aujourd'hui seulement : ${v} pts deviennent ${v + 3}.`, effet: { t: "film", filmId: f.filmId, plus: 3 } }; } },
  { cle: "jackpot", poids: 2, rare: true, faire: (c) => { const f = unFilm(c); if (!f) return null; return { famille: "film", titre: `Jackpot : ${f.title}`, court: "Jackpot", desc: "Un seul film vaut 20 pts aujourd'hui, peu importe son rang.", effet: { t: "film", filmId: f.filmId, fixe: 20 } }; } },
  // Un type de film
  { cle: "genre", poids: 4, faire: (c) => { const g = choisir(plusieurs(compter(c.pool.flatMap((d) => d.genres))), c.rand); return g ? { famille: "filtre", titre: `Journée ${g}`, court: `Journée ${g} +2`, desc: `+2 pts sur chaque film ${g}.`, effet: { t: "filtre", c: "genre", v: g, plus: 2 } } : null; } },
  { cle: "format", poids: 3, faire: (c) => { const f = choisir([...new Set(c.pool.flatMap(formatsDe))], c.rand); if (!f) return null; const nom = f === "4K UHD" ? "4K" : f; return { famille: "filtre", titre: `Journée ${nom}`, court: `Journée ${nom} +3`, desc: `+3 pts sur les films que tu as en ${f}.`, effet: { t: "filtre", c: "format", v: f, plus: 3 } }; } },
  { cle: "realisateur", poids: 3, faire: (c) => { const r = choisir(plusieurs(compter(c.pool.map((d) => d.director).filter(Boolean)), 2).filter((n) => c.pool.filter((d) => d.director === n).length >= 2), c.rand); return r ? { famille: "filtre", titre: `Carte blanche à ${r}`, court: `${r} +3`, desc: `+3 pts sur chaque film de ${r}.`, effet: { t: "filtre", c: "realisateur", v: r, plus: 3 } } : null; } },
  { cle: "decennie", poids: 3, faire: (c) => { const l = [...new Set(c.pool.filter((d) => d.year > 0).map((d) => decennieDe(d.year)))]; const x = choisir(l, c.rand); return x === null ? null : { famille: "filtre", titre: `Années ${x}`, court: `Années ${x} +2`, desc: `+2 pts sur les films des années ${x}.`, effet: { t: "filtre", c: "decennie", v: x, plus: 2 } }; } },
  { cle: "court", poids: 3, faire: (c) => c.pool.some((d) => d.runtime > 0 && d.runtime < 100) ? { famille: "filtre", titre: "Soirée courte", court: "Soirée courte +2", desc: "+2 pts sur les films de moins de 1 h 40.", effet: { t: "filtre", c: "court", plus: 2 } } : null },
  { cle: "long", poids: 3, faire: (c) => c.pool.some((d) => d.runtime >= 150) ? { famille: "filtre", titre: "Grand écran", court: "Grand écran +3", desc: "+3 pts sur les films de plus de 2 h 30.", effet: { t: "filtre", c: "long", plus: 3 } } : null },
  { cle: "classiques", poids: 3, faire: (c) => c.pool.some((d) => d.year > 0 && d.year < 1980) ? { famille: "filtre", titre: "Classiques", court: "Classiques +3", desc: "+3 pts sur les films d'avant 1980.", effet: { t: "filtre", c: "classique", plus: 3 } } : null },
  { cle: "coffret", poids: 3, faire: (c) => c.pool.some((d) => (d.copies ?? []).some((x) => x.nbFilms > 1)) ? { famille: "filtre", titre: "Jour de coffret", court: "Coffret +2", desc: "+2 pts sur les films qui viennent d'un coffret ou d'une compilation.", effet: { t: "filtre", c: "coffret", plus: 2 } } : null },
  // L'état de ta pile
  { cle: "oublies", poids: 4, faire: (c) => c.nonVus.some((d) => d.purchased && Date.parse(c.date) - Date.parse(d.purchased) >= PTS_OUBLIE_JOURS * JOUR) ? { famille: "filtre", titre: "Les oubliés", court: "Les oubliés +4", desc: "+4 pts sur les disques qui attendent depuis plus de 6 mois.", effet: { t: "filtre", c: "oublie", plus: 4 } } : null },
  { cle: "decouverte", poids: 4, faire: (c) => c.nonVus.length ? { famille: "filtre", titre: "Jour découverte", court: "Découverte +2", desc: "+2 pts sur un film que tu vois pour la première fois.", effet: { t: "filtre", c: "decouverte", plus: 2 } } : null },
  { cle: "revoyure", poids: 3, faire: () => ({ famille: "revoyure", titre: "Jour de revoyure", court: "Revoyure ×3", desc: "Une revoyure vaut 15 pts au lieu de 5.", effet: { t: "revoyure", x: 3 } }) },
  { cle: "frais", poids: 3, faire: () => ({ famille: "frais", titre: "Sorti de l'emballage", court: "Disque neuf ×2", desc: "Un disque neuf regardé dans sa première semaine rapporte +10 au lieu de +5.", effet: { t: "frais", x: 2 } }) },
  // Des seuils dans la journée
  { cle: "seuil-2", poids: 3, faire: () => ({ famille: "seuil", titre: "Séance double", court: "Séance double", desc: "Regarde 2 films aujourd'hui : +10 pts.", effet: { t: "seuil", films: 2, bonus: 10 } }) },
  { cle: "seuil-3", poids: 2, faire: () => ({ famille: "seuil", titre: "Triple programme", court: "Triple programme", desc: "Regarde 3 films aujourd'hui : +15 pts.", effet: { t: "seuil", films: 3, bonus: 15 } }) },
  // Les grosses promos
  { cle: "double", poids: 3, rare: true, faire: () => ({ famille: "mult", titre: "Double points", court: "Points ×2", desc: "Tout ce que tu regardes aujourd'hui vaut le double.", effet: { t: "mult", x: 2 } }) },
  { cle: "weekend", poids: 12, rare: true, faire: (c) => [0, 6].includes(jourSemaine(c.date)) ? { famille: "mult", titre: "Week-end cinéma", court: "Week-end ×1,5", desc: "Tout vaut une fois et demie plus de points.", effet: { t: "mult", x: 1.5 } } : null },
  { cle: "grace", poids: 3, rare: true, faire: () => ({ famille: "grace", titre: "Jour de grâce", court: "Jour de grâce", desc: "Un film vu ailleurs que sur disque aujourd'hui ne te coûte aucun point.", effet: { t: "grace" } }) },
];

const FAMILLES_UNIQUES = new Set(["film", "mult", "seuil"]); // un seul de ces types par jour, sinon ça devient trop gros

/** Spéciaux d'un jour (AAAA-MM-JJ) : toujours au moins un, deux dans environ 30 % des cas, une grosse promo environ un jour sur quatre. */
export function speciauxDuJour(date: string, films: Disc[], val: Map<string, number>): Special[] {
  const tuiles = films.filter((d) => !d.serieId);
  const pool = tuiles.filter((d) => !d.purchased || d.purchased <= date); // la collection telle qu'elle était ce jour-là
  const nonVus = pool.filter((d) => !(d.dates ?? []).some((x) => x < date && (!d.purchased || x >= d.purchased)));
  const rand = rng(graine(date));
  const ctx: Ctx = { date, pool, nonVus, val, rand };
  const choisis: Special[] = [];
  const utilise = (def: Def, s: Omit<Special, "id" | "rare">) => choisis.some((x) => x.id === def.cle || (FAMILLES_UNIQUES.has(s.famille) && x.famille === s.famille));

  const tirer = (rare: boolean): boolean => {
    const urne = DEFS.filter((d) => !!d.rare === rare).flatMap((d) => Array<Def>(d.poids).fill(d));
    for (const def of shuffle(urne, rand)) {
      const s = def.faire(ctx);
      if (s && !utilise(def, s)) { choisis.push({ ...s, id: def.cle, rare }); return true; }
    }
    return false;
  };

  tirer(false); // toujours un spécial du jour
  if (rand() < 0.3) tirer(false);
  if (rand() < 0.25) tirer(true);
  if (choisis.length === 0) choisis.push({ id: "double", famille: "mult", titre: "Double points", court: "Points ×2", desc: "Tout ce que tu regardes aujourd'hui vaut le double.", rare: true, effet: { t: "mult", x: 2 } });
  return choisis;
}

const correspond = (e: Extract<Effet, { t: "filtre" }>, d: Disc, date: string, premier: boolean): boolean => {
  switch (e.c) {
    case "genre": return d.genres.includes(String(e.v));
    case "format": return formatsDe(d).some((f) => f === e.v);
    case "decennie": return d.year > 0 && decennieDe(d.year) === e.v;
    case "realisateur": return d.director === e.v;
    case "court": return d.runtime > 0 && d.runtime < 100;
    case "long": return d.runtime >= 150;
    case "classique": return d.year > 0 && d.year < 1980;
    case "coffret": return (d.copies ?? []).some((c) => c.nbFilms > 1);
    case "decouverte": return premier;
    case "oublie": return premier && !!d.purchased && Date.parse(date) - Date.parse(d.purchased) >= PTS_OUBLIE_JOURS * JOUR;
  }
};

export interface Options { base: number; premier: boolean; date: string; bonusFrais: number; bonusOublie: number }

/** Points d'un visionnement un jour donné : la valeur de base, les bonus du film, puis les spéciaux du jour. */
export function appliquer(d: Disc, o: Options, speciaux: Special[]): { points: number; raisons: string[] } {
  let base = o.base, plus = o.bonusFrais + o.bonusOublie, mult = 1;
  const raisons: string[] = [];
  for (const s of speciaux) {
    const e = s.effet;
    if (e.t === "film" && e.filmId === d.filmId) {
      if (e.fixe !== undefined) base = e.fixe; else { base *= e.x ?? 1; plus += e.plus ?? 0; }
      raisons.push(s.court);
    } else if (e.t === "revoyure" && !o.premier) { base *= e.x; raisons.push(s.court); }
    else if (e.t === "filtre" && correspond(e, d, o.date, o.premier)) { plus += e.plus; raisons.push(s.court); }
    else if (e.t === "frais" && o.bonusFrais > 0) { plus += o.bonusFrais * (e.x - 1); raisons.push(s.court); }
    else if (e.t === "mult") { mult *= e.x; raisons.push(s.court); }
  }
  return { points: Math.round((base + plus) * mult), raisons };
}

/** Bonus de la journée si tu as regardé assez de films (le meilleur seuil atteint). */
export function bonusSeuil(speciaux: Special[], nbFilms: number): { points: number; titre: string } | null {
  const s = speciaux.find((x) => x.effet.t === "seuil" && nbFilms >= x.effet.films);
  return s && s.effet.t === "seuil" ? { points: s.effet.bonus, titre: s.titre } : null;
}
