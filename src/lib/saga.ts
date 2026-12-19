import "server-only";
import { datesSortie, idsALAffiche, partiesDeSaga, type PartieSaga } from "./tmdb";
import { blocDeuxSemaines } from "./speciaux";
import { fenetreSalle } from "./salle";
import { SPECIAUX_DEPUIS, jeu, jourLocal, type Entree, type Jeu, type Marathon } from "./jeu";
import { parFilm } from "./suggest";
import { figerPoints, getEntrees, getPointsFiges, getSeries } from "./data";
import type { Disc } from "./types";

const JOUR = 864e5;
const MAX_AVANT = 6; // une saga de plus de 7 films n'est pas un marathon réaliste
const AVANCE = 30; // le marathon commence 30 jours avant la sortie en salle
const DUREE_APRES_SORTIE = 21; // et se termine 3 semaines après (au plus tard à la fin de l'affiche) : l'affiche TMDB peut courir 100 jours, c'est beaucoup trop long pour une promo
const ajouter = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * JOUR).toISOString().slice(0, 10);

const PROBA_CINEMA = 50; // % de chances qu'un bloc de 2 semaines accueille le marathon d'un film à l'affiche : comme les autres promos, il n'entre pas parce qu'il est possible

const hache = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const MAX_MAISON = 7; // une saga de plus de 7 films n'est pas un marathon réaliste

/** « Dune » : le titre de la saga, sans « Part Two » ni « : Deuxième partie » : on garde le début commun des titres. */
function nomSaga(titres: string[]): string {
  const premier = titres[0];
  let n = premier.length;
  for (const t of titres) { let i = 0; while (i < n && i < t.length && t[i] === premier[i]) i++; n = i; }
  const base = premier.slice(0, n).replace(/[\s:–-]+$/, "").trim();
  return base.length >= 2 ? base : premier;
}

/** Les marathons possibles, de deux sortes :
 *  - avec le cinéma : pour chaque saga dont tu possèdes un film, la suite qui est (ou a été) en salle depuis le début des spéciaux, avec les films qui la précèdent ;
 *  - à la maison : tous les deux semaines, parfois, une saga dont tu as TOUS les films (jamais la même deux fois de suite).
 *  Que le film soit à l'affiche aujourd'hui ou que tu l'aies vu en salle, le marathon reste le même : tes points ne bougent pas.
 *  Une panne de TMDB = pas de marathon, jamais d'erreur. */
export async function getMarathons(tuiles: Disc[], entrees: Entree[], now = new Date()): Promise<Marathon[]> {
  const sagas = [...new Set(tuiles.flatMap((d) => (d.saga ? [d.saga] : [])))];
  if (!sagas.length) return [];
  const affiche = await idsALAffiche().catch(() => new Set<number>());
  const vusEnSalle = new Set(entrees.filter((e) => e.salle && e.tmdbId).map((e) => e.tmdbId!));
  const parSaga = new Map<number, PartieSaga[]>();
  const cinema = (await Promise.all(sagas.map(async (id): Promise<Marathon[]> => {
    try {
      const parts = await partiesDeSaga(id);
      parSaga.set(id, parts);
      const out: Marathon[] = [];
      for (const p of parts) {
        if (!p.sortie || (!affiche.has(p.tmdbId) && !vusEnSalle.has(p.tmdbId))) continue;
        const f = fenetreSalle(await datesSortie(p.tmdbId));
        if (!f || f.debut < SPECIAUX_DEPUIS) continue;
        const avant = parts.filter((x) => x.sortie && x.sortie < p.sortie!);
        if (!avant.length || avant.length > MAX_AVANT) continue;
        out.push({
          sagaId: id, nom: nomSaga([...avant.map((x) => x.titre), p.titre]), cinema: { tmdbId: p.tmdbId, titre: p.titre, posterPath: p.posterPath }, debut: ajouter(f.debut, -AVANCE), fin: [f.fin, ajouter(f.debut, DUREE_APRES_SORTIE)].sort()[0],
          avant: avant.map((x) => ({ tmdbId: x.tmdbId, titre: x.titre, posterPath: x.posterPath })),
        });
      }
      return out;
    } catch { return []; }
  }))).flat();

  // à la maison : un bloc de 2 semaines à la fois, du début des spéciaux à aujourd'hui, une saga complète tirée au sort parmi celles que tu possèdes en entier
  const avecCinema = new Set(cinema.map((m) => m.sagaId));
  // un marathon au cinéma est tiré au sort, bloc de 2 semaines par bloc, comme les promos du jour : il n'entre pas dans le flow juste parce qu'il est possible
  const cinemaTires: Marathon[] = cinema.flatMap((m) => {
    const blocs: Marathon[] = [];
    for (let b = blocDeuxSemaines(m.debut); b.debut <= m.fin; b = blocDeuxSemaines(ajouter(b.fin, 1))) {
      if (hache(`marathon:${m.sagaId}:${b.debut}`) % 100 >= PROBA_CINEMA) continue;
      blocs.push({ ...m, debut: [m.debut, b.debut].sort().at(-1)!, fin: [m.fin, b.fin].sort()[0] });
    }
    return blocs;
  });
  const maison: Marathon[] = [];
  const aujourdhui = jourLocal(now);
  let utilisees = new Set<number>();
  for (let b = blocDeuxSemaines(SPECIAUX_DEPUIS); b.debut <= aujourdhui; b = blocDeuxSemaines(ajouter(b.fin, 1))) {
    if (hache(`maison:${b.debut}`) % 100 >= 60) continue;
    const eligibles = [...parSaga].filter(([id, parts]) => {
      if (avecCinema.has(id)) return false;
      const sorties = parts.filter((p) => p.sortie && p.sortie <= b.fin);
      return sorties.length >= 2 && sorties.length <= MAX_MAISON && sorties.every((p) => tuiles.some((d) => d.tmdbId === p.tmdbId && !d.serieId && d.purchased <= b.fin));
    }).map(([id]) => id);
    let libres = eligibles.filter((id) => !utilisees.has(id));
    if (!libres.length) { utilisees = new Set(); libres = eligibles; }
    if (!libres.length) continue;
    const id = libres.sort((x, y) => x - y)[hache(`saga:${b.debut}`) % libres.length];
    utilisees.add(id);
    const avant = parSaga.get(id)!.filter((p) => p.sortie && p.sortie <= b.fin);
    maison.push({ sagaId: id, nom: nomSaga(avant.map((x) => x.titre)), debut: b.debut < SPECIAUX_DEPUIS ? SPECIAUX_DEPUIS : b.debut, fin: b.fin, avant: avant.map((x) => ({ tmdbId: x.tmdbId, titre: x.titre, posterPath: x.posterPath })) });
  }
  // une seule promo marathon à la fois : le marathon au cinéma passe d'abord, puis les autres ; un jour déjà pris ne l'est plus pour un autre
  const pris: [string, string][] = [];
  const unSeul: Marathon[] = [];
  for (const m of [...cinemaTires, ...maison].sort((x, y) => Number(!!y.cinema) - Number(!!x.cinema) || x.debut.localeCompare(y.debut))) {
    let restes: [string, string][] = [[m.debut, m.fin]];
    for (const [pd, pf] of pris) restes = restes.flatMap(([d, f]): [string, string][] => (pf < d || pd > f ? [[d, f]] : [...(d < pd ? [[d, ajouter(pd, -1)] as [string, string]] : []), ...(f > pf ? [[ajouter(pf, 1), f] as [string, string]] : [])]));
    for (const [d, f] of restes) { unSeul.push({ ...m, debut: d, fin: f }); pris.push([d, f]); }
  }
  return unSeul;
}

/** Le jeu complet, comme le montrent les pages : points, cinéma et marathons compris. */
export async function getJeu(discs: Disc[], now = new Date()): Promise<Jeu> {
  const tuiles = parFilm(discs), entrees = await getEntrees();
  const [marathons, series, fige] = await Promise.all([getMarathons(tuiles, entrees, now), getSeries(), getPointsFiges()]);
  const j = jeu(tuiles, entrees, now, marathons, series, fige);
  await figerPoints(j.aFiger); // les points donnés aujourd'hui ne bougeront plus
  return { ...j, aFiger: [] };
}
