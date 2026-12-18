import { accroche, aGrace, appliquer, bonusSeuil, speciauxDuJour, type Options, type Special } from "./speciaux";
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

/** Les promos ne s'appliquent qu'à partir de ce jour : les points déjà gagnés avant ne bougent jamais. */
export const SPECIAUX_DEPUIS = "2026-12-18";
const JOURS_RECENT = 30; // un film vu depuis moins de 30 jours (n'importe où) n'est pas proposé en promo

/** Les spéciaux d'un jour sont tirés une fois par date, puis gardés. */
export function contexte(films: Disc[]) {
  const val = valeurs(films);
  const cache = new Map<string, Special[]>();
  const sp = (date: string) => {
    if (date < SPECIAUX_DEPUIS) return [];
    let l = cache.get(date); if (!l) { l = speciauxDuJour(date, films, val); cache.set(date, l); } return l;
  };
  return { val, sp };
}
type Contexte = ReturnType<typeof contexte>;

/** Jour courant à Montréal (AAAA-MM-JJ) : c'est à minuit chez toi que les spéciaux changent, pas à minuit UTC. */
export const jourLocal = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(now);

const ecart = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / JOUR);

/** Les paramètres d'un visionnement : valeur du film, bonus du disque (neuf, oublié). */
function optionsDe(d: Disc, date: string, premier: boolean, c: Contexte): Options {
  const delai = d.purchased ? Date.parse(date) - Date.parse(d.purchased) : NaN;
  return { base: premier ? (c.val.get(d.filmId) ?? PTS_MIN) : PTS_REVOYURE, premier, date, bonusFrais: premier && delai <= 7 * JOUR ? PTS_DISQUE_FRAIS : 0, bonusOublie: premier && delai >= 365 * JOUR ? PTS_DISQUE_OUBLIE : 0 };
}

/** Points d'un visionnement de ce film ce jour-là : valeur du film, bonus du disque, puis spéciaux. */
function valeurDuJour(d: Disc, date: string, premier: boolean, c: Contexte) {
  const o = optionsDe(d, date, premier, c);
  const r = appliquer(d, o, c.sp(date));
  return { points: r.points, promos: r.raisons, raisons: [premier ? "premier visionnement" : "revoyure", ...(o.bonusFrais ? ["disque neuf"] : []), ...(o.bonusOublie ? ["disque oublié"] : []), ...r.raisons] };
}

export interface Offre { filmId: string; titre: string; base: number; points: number; promos: string[]; posterPath: string | null; accent: Disc["accent"] }
export interface Promo { special: Special; accroche: string; films: Offre[]; restant: number }

const surDisque = (d: Disc) => (d.dates ?? []).some((x) => !d.purchased || x >= d.purchased);
const pasVuSurDisque = (d: Disc) => !d.serieId && !surDisque(d);
const vuRecemment = (d: Disc, date: string) => (d.dates ?? []).some((x) => x <= date && ecart(date, x) <= JOURS_RECENT);

/** Les promos du jour, une par une, avec les films qu'elles touchent (ceux que tu n'as pas vus sur disque, ni vus récemment ailleurs). */
function promosDuJour(films: Disc[], c: Contexte, date: string): Promo[] {
  const tuiles = films.filter((d) => !d.serieId && !vuRecemment(d, date));
  const nouveaux = tuiles.filter(pasVuSurDisque), revus = tuiles.filter(surDisque);
  const offre = (d: Disc, premier: boolean, s: Special): Offre => {
    const o = optionsDe(d, date, premier, c);
    const sans = appliquer(d, o, []).points, avec = appliquer(d, o, [s]);
    return { filmId: d.filmId, titre: d.title, base: sans, points: avec.points, promos: avec.raisons, posterPath: d.posterPath ?? null, accent: d.accent };
  };
  return c.sp(date).map((s) => {
    const candidats = [...nouveaux.map((d) => offre(d, true, s)), ...(s.effets.some((e) => e.t === "revoyure") ? revus.map((d) => offre(d, false, s)) : [])];
    let touches = candidats.filter((x) => x.points > x.base).sort((a, b) => b.points - a.points || b.base - a.base).slice(0, 10);
    // seuils et jours de grâce ne touchent pas un film en particulier : on propose les films qui valent le plus
    if (!touches.length && s.effets.some((e) => e.t === "seuil")) touches = nouveaux.map((d) => offre(d, true, s)).sort((a, b) => b.base - a.base).slice(0, 8);
    return { special: s, accroche: accroche(s), films: touches, restant: ecart(s.fin, date) };
  });
}

/** Les films pas encore vus sur disque dont les points montent aujourd'hui, avec toutes les promos cumulées. `base` = sans promo. */
function offresDuJour(films: Disc[], c: Contexte, date: string): Record<string, Offre> {
  const out: Record<string, Offre> = {};
  for (const d of films) {
    if (!pasVuSurDisque(d) || vuRecemment(d, date)) continue;
    const o = optionsDe(d, date, true, c), sans = appliquer(d, o, []).points, avec = appliquer(d, o, c.sp(date));
    if (avec.points > sans) out[d.filmId] = { filmId: d.filmId, titre: d.title, base: sans, points: avec.points, promos: avec.raisons, posterPath: d.posterPath ?? null, accent: d.accent };
  }
  return out;
}

/** Ce que vaut un film aujourd'hui, pour sa fiche : null s'il est déjà vu sur disque. Un film vu récemment ne reçoit pas de promo. */
export function pointsAujourdhui(films: Disc[], filmId: string, now = new Date()): { points: number; base: number; speciaux: string[] } | null {
  const d = films.find((x) => x.filmId === filmId);
  if (!d || !pasVuSurDisque(d)) return null;
  const c = contexte(films), date = jourLocal(now), o = optionsDe(d, date, true, c);
  const base = appliquer(d, o, []).points;
  if (vuRecemment(d, date)) return { points: base, base, speciaux: [] };
  const r = appliquer(d, o, c.sp(date));
  return { points: r.points, base, speciaux: r.raisons };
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
  aujourdhui: string; // AAAA-MM-JJ à Montréal
  promos: Promo[]; // chaque promo en cours, avec les films qu'elle touche
  offres: Record<string, Offre>; // films dont les points montent aujourd'hui, pour les étiquettes sur les cartes
  valeurs: Record<string, number>; // points du premier visionnement, par film
  speciaux: Special[]; // les promos en vigueur aujourd'hui, des événements au spécial du jour (toujours au moins une)
  demain: Special[]; // les promos qui commencent demain
  recents: Gain[]; // derniers visionnements, du plus récent au plus ancien
}

/** Les points de chaque visionnement daté d'un film de la collection, depuis l'achat du disque (séries exclues), spéciaux du jour compris. */
export function gains(films: Disc[], c: Contexte = contexte(films)): Gain[] {
  const out: Gain[] = [];
  const parJour = new Map<string, number>();
  for (const d of films) {
    if (d.serieId) continue;
    let vus = 0; // visionnements déjà comptés pour ce film
    for (const date of d.dates ?? []) {
      if (d.purchased && date < d.purchased) continue; // vu avant l'achat : pas sur disque
      const r = valeurDuJour(d, date, vus === 0, c);
      out.push({ filmId: d.filmId, titre: d.title, date, points: r.points, raisons: r.raisons });
      parJour.set(date, (parJour.get(date) ?? 0) + 1);
      vus++;
    }
  }
  for (const [date, n] of parJour) {
    const b = bonusSeuil(c.sp(date), n);
    if (b) out.push({ filmId: "", titre: b.titre, date, points: b.points, raisons: [`${n} films ce jour-là`] });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Visionnements récents hors disque : film qu'on ne possède pas, ou vu avant l'achat du disque (streaming, cinéma, prêt…). Un jour de grâce les efface. */
export function pertes(films: Disc[], entrees: Entree[], now = new Date(), c: Contexte = contexte(films)): Gain[] {
  const achat = new Map<string, string>(); // film -> plus ancien achat
  const noter = (id: string, d: string) => { if (!achat.has(id) || d < achat.get(id)!) achat.set(id, d); };
  for (const d of films) if (!d.serieId) noter(d.filmId, d.purchased || "");
  const depuis = new Date(now.getTime() - JOURS_PERTE * JOUR).toISOString().slice(0, 10);
  return entrees
    .filter((e) => e.date > depuis && (!achat.has(e.filmId) || e.date < achat.get(e.filmId)!) && !aGrace(c.sp(e.date)))
    .map((e) => ({ filmId: e.filmId, titre: e.titre, date: e.date, points: PTS_AILLEURS, raisons: [achat.has(e.filmId) ? "vu avant l'achat du disque" : "pas dans ta collection"] }));
}

export function jeu(films: Disc[], entrees: Entree[] = [], now = new Date()): Jeu {
  const c = contexte(films), auj = jourLocal(now), dem = jourLocal(new Date(now.getTime() + JOUR));
  const g = gains(films, c), p = pertes(films, entrees, now, c);
  const gagne = g.reduce((a, x) => a + x.points, 0), perdu = p.reduce((a, x) => a + x.points, 0);
  const points = Math.max(0, gagne + perdu);
  const depuis = new Date(now.getTime() - 7 * JOUR).toISOString().slice(0, 10);
  const tout = [...g, ...p].sort((a, b) => b.date.localeCompare(a.date));
  return {
    points, visionnements: g.filter((x) => x.filmId).length, perdu, semaine: tout.filter((x) => x.date > depuis).reduce((a, x) => a + x.points, 0),
    niveau: niveau(points), recents: tout.slice(0, 6), aujourdhui: auj, promos: promosDuJour(films, c, auj), offres: offresDuJour(films, c, auj), valeurs: Object.fromEntries(c.val),
    speciaux: c.sp(auj), demain: c.sp(dem).filter((s) => s.debut === dem), // seulement ce qui commence demain
  };
}
