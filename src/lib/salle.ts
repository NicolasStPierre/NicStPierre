/** Le cinéma : un film vu en salle est une sortie, pas une entorse. Il ne coûte jamais de points et en rapporte (peu, sauf spécial).
 *  Rien n'est saisi à la main : un visionnement Letterboxd compte « en salle » s'il tombe dans la fenêtre d'affiche du film au Canada (données TMDB). */

const JOUR = 864e5;
/** Les films vus en salle ne comptent qu'à partir de ce jour : le passé plus ancien ne bouge pas. */
export const CINEMA_DEPUIS = "2026-11-18";
/** Un film reste en salle au plus ce nombre de jours après sa sortie, même si TMDB ne connaît pas sa date de sortie en ligne ou en disque. */
export const JOURS_AFFICHE = 100;
/** Combien de films dans la rangée « à l'affiche ». */
export const NB_AFFICHE = 10;

export interface FenetreSalle { debut: string; fin: string } // AAAA-MM-JJ, inclus
export interface FilmAffiche { tmdbId: number; titre: string; posterPath: string }

/** Ce que TMDB renvoie pour un film avec `append_to_response=release_dates`. */
export interface DatesTmdb {
  release_date?: string | null;
  release_dates?: { results?: { iso_3166_1: string; release_dates: { type: number; release_date: string }[] }[] };
}

const ajouter = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * JOUR).toISOString().slice(0, 10);

/** Fenêtre pendant laquelle le film était à l'affiche au Canada : de sa première sortie en salle (avant-premières comprises)
 *  jusqu'à la veille de sa sortie en ligne, en disque ou à la télé, et au plus JOURS_AFFICHE jours. Null si on ne sait pas. */
export function fenetreSalle(m: DatesTmdb, pays = "CA"): FenetreSalle | null {
  const liste = (m.release_dates?.results ?? []).find((r) => r.iso_3166_1 === pays)?.release_dates ?? [];
  const jour = (x: { release_date: string }) => x.release_date.slice(0, 10);
  const salle = liste.filter((x) => x.type >= 1 && x.type <= 3).map(jour).sort();
  // Sans date de salle au Canada, la date de sortie générale ne vaut « en salle » que si TMDB n'a rien de plus précis : un film qui sort
  // seulement en ligne (spectacle d'humour sur une plateforme…) a une date de sortie, mais jamais d'affiche.
  const tout = m.release_dates?.results ?? [];
  const aucuneInfo = tout.length === 0;
  const salleAilleurs = tout.some((r) => r.release_dates.some((x) => x.type >= 1 && x.type <= 3));
  const sortie = liste.length === 0 && (aucuneInfo || salleAilleurs) ? m.release_date : null;
  const debut = salle[0] ?? (sortie && /^\d{4}-\d{2}-\d{2}/.test(sortie) ? sortie.slice(0, 10) : null);
  if (!debut) return null;
  const apres = liste.filter((x) => x.type >= 4 && x.type <= 6).map(jour).filter((x) => x > debut).sort()[0];
  const plafond = ajouter(debut, JOURS_AFFICHE);
  return { debut, fin: apres && ajouter(apres, -1) < plafond ? ajouter(apres, -1) : plafond };
}

export const enSalle = (date: string, f: FenetreSalle | null | undefined): boolean => !!f && date >= f.debut && date <= f.fin;
