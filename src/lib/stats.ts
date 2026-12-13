import { indexRejouabilite } from "./replay-index";
import { minutesAVoir, minutesPossedees } from "./series";
import type { Disc, Serie } from "./types";

const MIN_PAR_FILM = 120; // une série compte en « films équivalents » : ses minutes ÷ 2 h

/** Nombre de films sur un disque (un coffret dont le « film principal » n'est que le coffret ne compte pas ce film). */
export const nbFilms = (d: Disc) => d.compilation.length + (d.mainIsBox ? 0 : 1);

export const FILMS_PAR_SEMAINE = 3;
export const SEMAINES_PAR_MOIS = [4, 9, 13]; // 1, 2 et 3 mois

export function stock(discs: Disc[], series: Serie[] = []) {
  // un disque compilation compte pour tous ses films non vus
  const films = discs.flatMap((d) => [...(d.seen || d.mainIsBox ? [] : [d.runtime]), ...d.compilation.filter((c) => !c.seen).map((c) => c.runtime)]);
  const minSeries = series.reduce((a, s) => a + minutesAVoir(s), 0); // saisons du coffret pas encore cochées
  const equivalents = Math.ceil(minSeries / MIN_PAR_FILM);
  return {
    films: films.length,
    series: series.length,
    heures: Math.round((films.reduce((a, m) => a + m, 0) + minSeries) / 60),
    semaines: Math.ceil((films.length + equivalents) / FILMS_PAR_SEMAINE),
  };
}

export const totalDepense = (discs: Disc[], series: Serie[] = []) => discs.reduce((a, d) => a + d.price, 0) + series.reduce((a, s) => a + s.price, 0);

/** Prix moyen payé par disque (les disques sans prix ne comptent pas). */
export function prixMoyen(discs: Disc[]): number {
  const payes = discs.filter((d) => d.priceKnown);
  return payes.length ? payes.reduce((a, d) => a + d.price, 0) / payes.length : 0;
}

/** Films regardés par mois : visionnements datés des 12 derniers mois (revisionnements inclus),
 *  divisés par la durée de l'historique si elle est plus courte que 12 mois. */
export function filmsParMois(dates: string[], today = new Date()): number {
  const fin = today.getTime(), debut = fin - 365 * 864e5;
  const t = dates.map((d) => Date.parse(d)).filter((x) => Number.isFinite(x) && x > debut && x <= fin + 864e5);
  if (!t.length) return 0;
  const mois = Math.min(12, Math.max(1, (fin - Math.min(...t)) / (30.4375 * 864e5)));
  return t.length / mois;
}


export interface Hypotheses { resalePct: number; viewsFactor: number; playerPrice: number; playerMonths: number }

/** « Ça te coûterait tant par mois » : un disque est un actif qui s'amortit.
 *  coût d'un visionnement = (prix − revente) ÷ visionnements estimés par l'indice de rejouabilité du disque, en moyenne sur la collection ;
 *  coût mensuel = coût d'un visionnement × films regardés par mois + lecteur amorti. */
export function coutParMois(discs: Disc[], dates: string[], h: Hypotheses, today = new Date(), series: Serie[] = []) {
  const payes = discs.filter((d) => d.priceKnown); // un prix de 0 $ saisi compte (cadeau, collection offerte)
  const nb = (d: Disc) => nbFilms(d); // films sur le disque : le prix se répartit entre eux
  const films = payes.reduce((a, d) => a + nb(d), 0); // la moyenne se fait par film, pas par disque : un coffret de 25 films pèse 25 fois
  const prix = films ? payes.reduce((a, d) => a + d.price, 0) / films : 0, rythme = filmsParMois(dates, today);
  const revente = prix * (h.resalePct / 100);
  const vuesDe = (d: Disc) => indexRejouabilite(d, discs).estimatedWatches * h.viewsFactor;
  const vues = films ? payes.reduce((a, d) => a + nb(d) * vuesDe(d), 0) / films : 1;
  const parVisionnement = films ? payes.reduce((a, d) => a + (d.price * (1 - h.resalePct / 100)) / vuesDe(d), 0) / films : 0;
  // Séries : chaque coffret pèse en films équivalents (minutes ÷ 2 h) et se regarde autant de fois qu'un film moyen de la collection.
  const eq = (s: Serie) => Math.max(1, minutesPossedees(s) / MIN_PAR_FILM);
  const sp = series.filter((s) => s.priceKnown);
  const nbEq = sp.reduce((a, s) => a + eq(s), 0);
  const vuesMoy = vues > 0 ? vues : h.viewsFactor;
  const toutFilms = films + nbEq;
  if (nbEq > 0 && toutFilms > 0) {
    const prixTotal = payes.reduce((a, d) => a + d.price, 0) + sp.reduce((a, s) => a + s.price, 0);
    const pvSeries = sp.reduce((a, s) => a + (s.price * (1 - h.resalePct / 100)) / vuesMoy, 0);
    const pv = ((parVisionnement * films) + pvSeries) / toutFilms;
    const px = prixTotal / toutFilms;
    const lec = h.playerPrice / Math.max(h.playerMonths, 1);
    return { prix: px, revente: px * (h.resalePct / 100), vues: (vues * films + vuesMoy * nbEq) / toutFilms, parVisionnement: pv, rythme, lecteur: lec, parMois: pv * rythme + lec };
  }
  const lecteur = h.playerPrice / Math.max(h.playerMonths, 1);
  return { prix, revente, vues, parVisionnement, rythme, lecteur, parMois: parVisionnement * rythme + lecteur };
}
