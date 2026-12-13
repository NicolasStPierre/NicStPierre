import { indexRejouabilite } from "./replay-index";
import type { Disc } from "./types";

/** Nombre de films sur un disque (un coffret dont le « film principal » n'est que le coffret ne compte pas ce film). */
export const nbFilms = (d: Disc) => d.compilation.length + (d.mainIsBox ? 0 : 1);

export const FILMS_PAR_SEMAINE = 3;
export const SEMAINES_PAR_MOIS = [4, 9, 13]; // 1, 2 et 3 mois

export function stock(discs: Disc[]) {
  // un disque compilation compte pour tous ses films non vus
  const films = discs.flatMap((d) => [...(d.seen || d.mainIsBox ? [] : [d.runtime]), ...d.compilation.filter((c) => !c.seen).map((c) => c.runtime)]);
  return {
    films: films.length,
    heures: Math.round(films.reduce((a, m) => a + m, 0) / 60),
    semaines: Math.ceil(films.length / FILMS_PAR_SEMAINE),
  };
}

export const totalDepense = (discs: Disc[]) => discs.reduce((a, d) => a + d.price, 0);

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
export function coutParMois(discs: Disc[], dates: string[], h: Hypotheses, today = new Date()) {
  const payes = discs.filter((d) => d.priceKnown); // un prix de 0 $ saisi compte (cadeau, collection offerte)
  const nb = (d: Disc) => nbFilms(d); // films sur le disque : le prix se répartit entre eux
  const films = payes.reduce((a, d) => a + nb(d), 0); // la moyenne se fait par film, pas par disque : un coffret de 25 films pèse 25 fois
  const prix = films ? payes.reduce((a, d) => a + d.price, 0) / films : 0, rythme = filmsParMois(dates, today);
  const revente = prix * (h.resalePct / 100);
  const vuesDe = (d: Disc) => indexRejouabilite(d, discs).estimatedWatches * h.viewsFactor;
  const vues = films ? payes.reduce((a, d) => a + nb(d) * vuesDe(d), 0) / films : 1;
  const parVisionnement = films ? payes.reduce((a, d) => a + (d.price * (1 - h.resalePct / 100)) / vuesDe(d), 0) / films : 0;
  const lecteur = h.playerPrice / Math.max(h.playerMonths, 1);
  return { prix, revente, vues, parVisionnement, rythme, lecteur, parMois: parVisionnement * rythme + lecteur };
}
