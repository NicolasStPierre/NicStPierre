import type { Serie } from "./types";

/** Saisons du coffret avec leurs détails. */
export const saisonsPossedees = (s: Serie) => s.seasons.filter((x) => s.owned.includes(x.n));
export const minutesPossedees = (s: Serie) => saisonsPossedees(s).reduce((a, x) => a + x.minutes, 0);
export const episodesPossedes = (s: Serie) => saisonsPossedees(s).reduce((a, x) => a + x.episodes, 0);
/** Minutes qu'il reste à regarder (saisons du coffret pas encore cochées). */
export const minutesAVoir = (s: Serie) => saisonsPossedees(s).filter((x) => !s.seen.includes(x.n)).reduce((a, x) => a + x.minutes, 0);
export const integrale = (s: Serie) => s.seasons.length > 0 && s.seasons.every((x) => s.owned.includes(x.n));
export const anneesSerie = (s: Serie) => (s.firstYear ? (s.lastYear && s.lastYear !== s.firstYear ? `${s.firstYear} à ${s.lastYear}` : `${s.firstYear}`) : "");
