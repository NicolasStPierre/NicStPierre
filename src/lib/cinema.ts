import "server-only";
import { aLAffiche, datesSortie } from "./tmdb";
import { CINEMA_DEPUIS, enSalle, fenetreSalle, type FenetreSalle, type FilmAffiche } from "./salle";

/** La rangée « à l'affiche » : si TMDB ne répond pas, la rangée disparaît, rien d'autre ne casse. */
export async function getAffiche(): Promise<FilmAffiche[]> {
  try { return await aLAffiche(); } catch { return []; }
}

export interface CandidatSalle { tmdbId: number; annee: number | null; date: string }

/** Pour chaque visionnement récent d'un film récent : était-il à l'affiche au Canada ce jour-là ?
 *  Retourne les visionnements en salle, sous la forme `tmdbId:date`. Une panne de TMDB = pas de cinéma, jamais d'erreur. */
export async function visionnementsEnSalle(l: CandidatSalle[]): Promise<Set<string>> {
  // un film sorti il y a plus d'un an n'est plus en salle : on ne l'interroge pas
  const utiles = l.filter((x) => x.date >= CINEMA_DEPUIS && (x.annee === null || x.annee >= Number(x.date.slice(0, 4)) - 1));
  const ids = [...new Set(utiles.map((x) => x.tmdbId))];
  const fenetres = new Map<number, FenetreSalle | null>();
  await Promise.all(ids.map(async (id) => { try { fenetres.set(id, fenetreSalle(await datesSortie(id))); } catch { fenetres.set(id, null); } }));
  return new Set(utiles.filter((x) => enSalle(x.date, fenetres.get(x.tmdbId))).map((x) => `${x.tmdbId}:${x.date}`));
}
