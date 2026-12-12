import { indexRejouabilite } from "./replay-index";
import type { Disc } from "./types";

export const FILMS_PAR_SEMAINE = 3;
export const SEMAINES_PAR_MOIS = [4, 9, 13]; // 1, 2 et 3 mois

export function stock(discs: Disc[]) {
  const nonVus = discs.filter((d) => !d.seen);
  return {
    films: nonVus.length,
    heures: Math.round(nonVus.reduce((a, d) => a + d.runtime, 0) / 60),
    semaines: Math.ceil(nonVus.length / FILMS_PAR_SEMAINE),
  };
}

export const totalDepense = (discs: Disc[]) => discs.reduce((a, d) => a + d.price, 0);

/** Prix moyen payé par disque (les disques sans prix ne comptent pas). */
export function prixMoyen(discs: Disc[]): number {
  const payes = discs.filter((d) => d.price > 0);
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

export interface Hypotheses { resalePct: number; lifetimeViews: number; playerPrice: number; playerMonths: number }

export interface Hypotheses { resalePct: number; playerPrice: number; playerMonths: number }

/** « Ça te coûterait tant par mois » : un disque est un actif qui s'amortit.
 *  coût d'un visionnement = (prix − revente) ÷ visionnements estimés par l'indice de rejouabilité du disque, en moyenne sur la collection ;
 *  coût mensuel = coût d'un visionnement × films regardés par mois + lecteur amorti. */
export function coutParMois(discs: Disc[], dates: string[], h: Hypotheses, today = new Date()) {
  const payes = discs.filter((d) => d.price > 0);
  const prix = prixMoyen(discs), rythme = filmsParMois(dates, today);
  const revente = prix * (h.resalePct / 100);
  const vues = payes.length ? payes.reduce((a, d) => a + indexRejouabilite(d, discs).estimatedWatches, 0) / payes.length : 1;
  const parVisionnement = payes.length
    ? payes.reduce((a, d) => a + (d.price * (1 - h.resalePct / 100)) / indexRejouabilite(d, discs).estimatedWatches, 0) / payes.length
    : 0;
  const lecteur = h.playerPrice / Math.max(h.playerMonths, 1);
  return { prix, revente, vues, parVisionnement, rythme, lecteur, parMois: parVisionnement * rythme + lecteur };
}
