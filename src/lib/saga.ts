import "server-only";
import { datesSortie, idsALAffiche, partiesDeSaga } from "./tmdb";
import { fenetreSalle } from "./salle";
import { SPECIAUX_DEPUIS, jeu, type Entree, type Jeu, type Marathon } from "./jeu";
import { parFilm } from "./suggest";
import { getEntrees } from "./data";
import type { Disc } from "./types";

const JOUR = 864e5;
const MAX_AVANT = 6; // une saga de plus de 7 films n'est pas un marathon réaliste
const AVANCE = 30; // le marathon commence 30 jours avant la sortie en salle
const ajouter = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * JOUR).toISOString().slice(0, 10);

/** Les marathons possibles : pour chaque saga dont tu possèdes un film, la suite qui est (ou a été) en salle depuis le début des spéciaux,
 *  avec les films qui la précèdent. Que le film soit à l'affiche aujourd'hui ou que tu l'aies vu en salle, le marathon reste le même : tes points ne bougent pas.
 *  Une panne de TMDB = pas de marathon, jamais d'erreur. */
export async function getMarathons(tuiles: Disc[], entrees: Entree[]): Promise<Marathon[]> {
  const sagas = [...new Set(tuiles.flatMap((d) => (d.saga ? [d.saga] : [])))];
  if (!sagas.length) return [];
  const affiche = await idsALAffiche().catch(() => new Set<number>());
  const vusEnSalle = new Set(entrees.filter((e) => e.salle && e.tmdbId).map((e) => e.tmdbId!));
  const res = await Promise.all(sagas.map(async (id): Promise<Marathon[]> => {
    try {
      const parts = await partiesDeSaga(id);
      const out: Marathon[] = [];
      for (const p of parts) {
        if (!p.sortie || (!affiche.has(p.tmdbId) && !vusEnSalle.has(p.tmdbId))) continue;
        const f = fenetreSalle(await datesSortie(p.tmdbId));
        if (!f || f.debut < SPECIAUX_DEPUIS) continue;
        const avant = parts.filter((x) => x.sortie && x.sortie < p.sortie!);
        if (!avant.length || avant.length > MAX_AVANT) continue;
        out.push({
          sagaId: id, nom: "", cinema: { tmdbId: p.tmdbId, titre: p.titre, posterPath: p.posterPath }, debut: ajouter(f.debut, -AVANCE), fin: f.fin,
          avant: avant.map((x) => ({ tmdbId: x.tmdbId, titre: x.titre, posterPath: x.posterPath })),
        });
      }
      return out.map((m) => ({ ...m, nom: nomSaga(m) }));
    } catch { return []; }
  }));
  return res.flat();
}

/** « Dune » : le titre de la saga, sans « Part Two » ni « : Deuxième partie » : on garde le début commun des titres. */
function nomSaga(m: Marathon): string {
  const titres = [...m.avant.map((x) => x.titre), m.cinema.titre];
  const premier = titres[0];
  let n = premier.length;
  for (const t of titres) { let i = 0; while (i < n && i < t.length && t[i] === premier[i]) i++; n = i; }
  const base = premier.slice(0, n).replace(/[\s:–-]+$/, "").trim();
  return base.length >= 2 ? base : premier;
}

/** Le jeu complet, comme le montrent les pages : points, cinéma et marathons compris. */
export async function getJeu(discs: Disc[], now = new Date()): Promise<Jeu> {
  const tuiles = parFilm(discs), entrees = await getEntrees();
  return jeu(tuiles, entrees, now, await getMarathons(tuiles, entrees));
}
