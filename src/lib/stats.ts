import type { Disc } from "./types";

export const FILMS_PAR_SEMAINE = 3;
export const SEMAINES_PAR_MOIS = [4, 9, 13]; // 1, 2 et 3 mois

export function stock(discs: Disc[]) {
  const nonVus = discs.filter((d) => !d.watched);
  return {
    films: nonVus.length,
    heures: Math.round(nonVus.reduce((a, d) => a + d.runtime, 0) / 60),
    semaines: Math.ceil(nonVus.length / FILMS_PAR_SEMAINE),
  };
}

export const totalDepense = (discs: Disc[]) => discs.reduce((a, d) => a + d.price, 0);
