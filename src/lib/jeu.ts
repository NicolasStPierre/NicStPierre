import { scoreGouts, type NoteFilm } from "./taste";
import type { Disc } from "./types";

/** Points : chaque visionnement d'un film de ta collection, après l'achat du disque, rapporte des points.
 *  Tout vient du journal Letterboxd (flux RSS ou export) : rien à saisir. Plus tu regardes ton étagère, plus tu montes. */

const JOUR = 864e5;
export const PTS_MAX = 10; // le film que tu devrais le plus voir
export const PTS_MIN = 3; // le film qui presse le moins
export const PTS_REVOYURE = 5; // une revoyure rapporte peu : on pousse d'abord vers ce qui n'a pas été vu
export const PTS_DISQUE_FRAIS = 5; // vu dans la semaine qui suit l'achat
export const PTS_DISQUE_OUBLIE = 5; // un disque qui attendait depuis plus d'un an

export const PTS_AILLEURS = -5; // un film regardé ailleurs que sur ton disque
export const JOURS_PERTE = 30; // les pertes ne comptent que sur les 30 derniers jours : le passé ne te pénalise pas

export interface Entree { filmId: string; titre: string; date: string }

/** Valeur en points du premier visionnement de chaque film de la collection : de 10 (le plus important à voir pour toi) à 3.
 *  L'importance suit tes goûts : l'affinité de chaque film avec les genres et réalisateurs que tu as bien notés sur Letterboxd.
 *  Sans assez de notes, les plus vieux achats passent d'abord. Le classement porte sur toute la collection, vus compris, pour que
 *  les points d'un film déjà regardé ne bougent pas quand tu en regardes un autre. */
export function valeurs(films: Disc[]): Map<string, number> {
  const tuiles = films.filter((d) => !d.serieId);
  const notes: NoteFilm[] = tuiles.filter((d) => d.rating !== null).map((d) => ({ filmId: d.filmId, rating: d.rating!, genres: d.genres, director: d.director }));
  const classes = tuiles
    .map((d) => ({ d, p: scoreGouts({ filmId: d.filmId, genres: d.genres, director: d.director }, notes)?.score ?? 5 }))
    .sort((a, b) => b.p - a.p || (a.d.purchased || "").localeCompare(b.d.purchased || "") || a.d.title.localeCompare(b.d.title, "fr"));
  const n = classes.length;
  return new Map(classes.map(({ d }, i) => [d.filmId, n <= 1 ? PTS_MAX : Math.round(PTS_MAX - ((PTS_MAX - PTS_MIN) * i) / (n - 1))]));
}

export interface AGagner { filmId: string; titre: string; points: number; posterPath: string | null; accent: Disc["accent"] }

/** Films pas encore vus sur disque, les plus gros points d'abord. */
export function aGagner(films: Disc[], max = 6): AGagner[] {
  const v = valeurs(films);
  return films
    .filter((d) => !d.serieId && !(d.dates ?? []).some((x) => !d.purchased || x >= d.purchased))
    .map((d) => ({ filmId: d.filmId, titre: d.title, points: v.get(d.filmId) ?? PTS_MIN, posterPath: d.posterPath ?? null, accent: d.accent }))
    .sort((a, b) => b.points - a.points)
    .slice(0, max);
}

export interface Gain { filmId: string; titre: string; date: string; points: number; raisons: string[] }

export const NIVEAUX = [
  { nom: "Spectateur du dimanche", min: 0 },
  { nom: "Habitué du salon", min: 50 },
  { nom: "Rat de vidéoclub", min: 150 },
  { nom: "Projectionniste", min: 300 },
  { nom: "Gardien de la cinémathèque", min: 600 },
  { nom: "Gaston en personne", min: 1000 },
];

export interface Niveau { n: number; nom: string; min: number; suivant: number | null; suivantNom: string | null }

export function niveau(pts: number): Niveau {
  let i = 0;
  NIVEAUX.forEach((x, k) => { if (pts >= x.min) i = k; });
  return { n: i + 1, nom: NIVEAUX[i].nom, min: NIVEAUX[i].min, suivant: NIVEAUX[i + 1]?.min ?? null, suivantNom: NIVEAUX[i + 1]?.nom ?? null };
}

export interface Jeu {
  points: number;
  perdu: number; // points perdus sur les 30 derniers jours (négatif)
  visionnements: number; // visionnements sur disque, revoyures comprises
  semaine: number; // points gagnés les 7 derniers jours
  niveau: Niveau;
  aGagner: AGagner[]; // les films qui rapportent le plus, pas encore vus sur disque
  valeurs: Record<string, number>; // points du premier visionnement, par film
  recents: Gain[]; // derniers visionnements, du plus récent au plus ancien
}

/** Les points de chaque visionnement daté d'un film de la collection, depuis l'achat du disque (séries exclues). */
export function gains(films: Disc[]): Gain[] {
  const out: Gain[] = [];
  const val = valeurs(films);
  for (const d of films) {
    if (d.serieId) continue;
    const achat = d.purchased ? Date.parse(d.purchased) : NaN;
    let vus = 0; // visionnements déjà comptés pour ce film
    for (const date of d.dates ?? []) {
      if (d.purchased && date < d.purchased) continue; // vu avant l'achat : pas sur disque
      const raisons: string[] = [];
      let points = vus === 0 ? (val.get(d.filmId) ?? PTS_MIN) : PTS_REVOYURE;
      raisons.push(vus === 0 ? "premier visionnement" : "revoyure");
      const delai = Number.isFinite(achat) ? Date.parse(date) - achat : NaN;
      if (vus === 0 && delai <= 7 * JOUR) { points += PTS_DISQUE_FRAIS; raisons.push("disque neuf"); }
      if (vus === 0 && delai >= 365 * JOUR) { points += PTS_DISQUE_OUBLIE; raisons.push("disque oublié"); }
      out.push({ filmId: d.filmId, titre: d.title, date, points, raisons });
      vus++;
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Visionnements récents hors disque : film qu'on ne possède pas, ou vu avant l'achat du disque (streaming, cinéma, prêt…). */
export function pertes(films: Disc[], entrees: Entree[], now = new Date()): Gain[] {
  const achat = new Map<string, string>(); // film -> plus ancien achat
  const noter = (id: string, d: string) => { if (!achat.has(id) || d < achat.get(id)!) achat.set(id, d); };
  for (const d of films) if (!d.serieId) noter(d.filmId, d.purchased || "");
  const depuis = new Date(now.getTime() - JOURS_PERTE * JOUR).toISOString().slice(0, 10);
  return entrees
    .filter((e) => e.date > depuis && (!achat.has(e.filmId) || e.date < achat.get(e.filmId)!))
    .map((e) => ({ filmId: e.filmId, titre: e.titre, date: e.date, points: PTS_AILLEURS, raisons: [achat.has(e.filmId) ? "vu avant l'achat du disque" : "pas dans ta collection"] }));
}

export function jeu(films: Disc[], entrees: Entree[] = [], now = new Date()): Jeu {
  const g = gains(films), p = pertes(films, entrees, now);
  const gagne = g.reduce((a, x) => a + x.points, 0), perdu = p.reduce((a, x) => a + x.points, 0);
  const points = Math.max(0, gagne + perdu);
  const depuis = new Date(now.getTime() - 7 * JOUR).toISOString().slice(0, 10);
  const tout = [...g, ...p].sort((a, b) => b.date.localeCompare(a.date));
  return {
    points, visionnements: g.length, perdu, semaine: tout.filter((x) => x.date > depuis).reduce((a, x) => a + x.points, 0),
    niveau: niveau(points), recents: tout.slice(0, 6), aGagner: aGagner(films), valeurs: Object.fromEntries(valeurs(films)),
  };
}
