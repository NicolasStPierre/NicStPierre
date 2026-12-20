import { accroche, aGrace, appliquer, appliquerSalle, bonusSeuil, bonusSerie, cinemaDe, pourquoi, PTS_CINEMA, speciauxDuJour, type Options, type Special } from "./speciaux";
import { scoreGouts, type NoteFilm } from "./taste";
import type { Disc, Serie } from "./types";

/** Points : chaque visionnement d'un film de ta collection, après l'achat du disque, rapporte des points.
 *  Tout vient du journal Letterboxd (flux RSS ou export) : rien à saisir. Plus tu regardes ton étagère, plus tu montes. */

const JOUR = 864e5;
export const PTS_MAX = 10; // le film que tu devrais le plus voir
export const PTS_MIN = 3; // le film qui presse le moins
export const PTS_REVOYURE = 5; // une revoyure rapporte peu : on pousse d'abord vers ce qui n'a pas été vu
export const PTS_DISQUE_FRAIS = 5; // vu dans la semaine qui suit l'achat
export const PTS_DISQUE_OUBLIE = 5; // un disque qui attendait depuis plus d'un an

export const PTS_AILLEURS = -5; // un film déjà vu, revu ailleurs que sur ton disque (une première écoute ne coûte rien : découvrir est libre)
export const PTS_AILLEURS_ANCIEN = -3; // même chose, mais la dernière fois remonte à plus d'un an
export const JOURS_ANCIEN = 365;
export const JOURS_PERTE = 30; // les pertes ne comptent que sur les 30 derniers jours : le passé ne te pénalise pas

export { PTS_CINEMA };
/** `salle` : le film était à l'affiche au Canada ce jour-là (vu au cinéma) : aucune perte, quelques points. */
export interface Entree { filmId: string; titre: string; date: string; salle?: boolean; tmdbId?: number }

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

export interface Offre {
  filmId: string; titre: string; base: number; points: number; promos: string[];
  posterPath: string | null; backdropPath: string | null; logoPath?: string | null; accent: Disc["accent"]; formats: string[];
  depuis: number | null; // jours depuis l'achat du disque
  note?: string; // « Depuis 11 mois » : pourquoi ce film est dans la promo
  seul?: number; // ce que la promo de la bande rapporte à elle seule (sert à choisir les films, pas à l'affichage)
}
/** Mise en page d'une promo : une sélection (grand + affiches), une étagère d'affiches, un duo avec total, un suivi de jours, ou seulement le titre. */
export type Disposition = "selection" | "etagere" | "double" | "serie" | "info" | "affiche" | "saga";
export type Teinte = "O" | "Y" | "B";
export interface JourSerie { date: string; etat: "ok" | "aujourdhui" | "rate" | "attente" }
export interface Promo {
  special: Special; accroche: string; films: Offre[]; total?: number; restant: number; // total : tous les films que touche la promo (films : ceux qu'on montre)
  disposition: Disposition; teinte: Teinte; pourquoi: string;
  bonus?: number; // double, série : bonus de la promo
  jours?: JourSerie[]; // série
  saga?: { nom: string; cagnotte: number; etapes: EtapeSaga[] }; // marathon de saga
}

const surDisque = (d: Disc) => (d.dates ?? []).some((x) => !d.purchased || x >= d.purchased);
const pasVuSurDisque = (d: Disc) => !d.serieId && !surDisque(d);
const vuRecemment = (d: Disc, date: string) => (d.dates ?? []).some((x) => x <= date && ecart(date, x) <= JOURS_RECENT);

const MOIS = 30;
const formatsOf = (d: Disc) => (d.copies ?? [d]).map((c) => c.format);

/** Une offre : ce que le film vaut aujourd'hui, avec ou sans promo, et de quoi l'afficher. */
function fabriquer(d: Disc, base: number, points: number, promos: string[], date: string, s?: Special): Offre {
  const depuis = d.purchased ? Math.max(0, ecart(date, d.purchased.slice(0, 10))) : null;
  const critere = s?.effets.find((e) => e.t === "filtre");
  const note = critere && critere.t === "filtre" && depuis !== null ? (critere.c === "oublie" ? `Depuis ${Math.max(1, Math.floor(depuis / MOIS))} mois` : critere.c === "recent" ? `Acheté il y a ${depuis} j` : undefined) : undefined;
  return { filmId: d.filmId, titre: d.title, base, points, promos, posterPath: d.posterPath ?? null, backdropPath: d.backdropPath ?? null, logoPath: d.logoPath ?? null, accent: d.accent, formats: formatsOf(d), depuis, note };
}

const disposition = (s: Special): Disposition => {
  if (s.effets.some((e) => e.t === "cinema")) return "affiche";
  if (s.effets.some((e) => e.t === "serie")) return "serie";
  if (s.effets.some((e) => e.t === "seuil")) return "double";
  if (s.effets.some((e) => e.t === "anniv" || (e.t === "filtre" && ["oublie", "decouverte", "recent", "annee"].includes(e.c)))) return "etagere";
  return "selection";
};
const NB: Record<Disposition, number> = { selection: 10, etagere: 14, double: 2, serie: 0, info: 0, affiche: 0, saga: 0 };
/** Les promos d'un seul film (film du jour, jackpot…) n'ont pas de bande : ce film est mis en avant plus haut, avec l'étiquette de la promo. */
const filmSeul = (s: Special) => s.effets.every((e) => e.t === "film");
/** Un multiplicateur sur tout le catalogue (Double points, Week-end, Black Friday…) : le site passe en « mode PROMO » au lieu de lui faire une bande. */
export const toutLeCatalogue = (s: Special) => s.effets.some((e) => e.t === "mult");
export const multDe = (s: Special) => { const m = s.effets.find((e) => e.t === "mult"); return m && m.t === "mult" ? m.x : 1; };
const PREFEREE: Record<Special["portee"], Teinte> = { evenement: "O", jour: "Y", "3j": "B", "2s": "B", mois: "O" };
const TEINTES: Teinte[] = ["O", "Y", "B"];

/** Un film dans une promo. Le prix affiché est ce que le film vaut vraiment aujourd'hui, toutes les promos du jour cumulées (comme sur sa fiche) ;
 *  `seul` : l'apport de cette promo seule, pour savoir si le film en fait partie. */
function offreDePromo(d: Disc, premier: boolean, s: Special, c: Contexte, date: string): Offre {
  const o = optionsDe(d, date, premier, c);
  const sans = appliquer(d, o, []).points, seule = appliquer(d, o, [s]).points, tout = appliquer(d, o, c.sp(date));
  return { ...fabriquer(d, sans, tout.points, tout.raisons, date, s), seul: seule };
}

/** Tous les films de ta collection que touche une promo, du plus payant au moins payant : la page de la promo (la bande de l'accueil n'en montre que quelques-uns). */
export function filmsDePromo(films: Disc[], c: Contexte, date: string, s: Special): Offre[] {
  const tuiles = films.filter((d) => !d.serieId && !vuRecemment(d, date));
  const nouveaux = tuiles.filter(pasVuSurDisque), revus = tuiles.filter(surDisque);
  const candidats = [...nouveaux.map((d) => offreDePromo(d, true, s, c, date)), ...(s.effets.some((e) => e.t === "revoyure") ? revus.map((d) => offreDePromo(d, false, s, c, date)) : [])];
  const touches = candidats.filter((x) => (x.seul ?? x.points) > x.base).sort((a, b) => (b.seul ?? b.points) - (a.seul ?? a.points) || b.base - a.base);
  // un bonus de journée (seuil, grâce…) ne vise pas un film en particulier : tous les films pas encore vus sont bons pour l'atteindre
  return touches.length ? touches : disposition(s) === "double" ? nouveaux.map((d) => offreDePromo(d, true, s, c, date)).sort((a, b) => b.base - a.base) : [];
}

/** Les promos du jour, une bande par promo, sans film en double : la vedette et les meilleures affaires d'abord, puis chaque bande avec ce qui reste. */
function promosDuJour(films: Disc[], c: Contexte, date: string, deja: Set<string>, jourVus: Set<string>, empruntables: Set<string> = new Set(), pris: Set<string> = new Set()): Promo[] {
  const tuiles = films.filter((d) => !d.serieId && !vuRecemment(d, date));
  const nouveaux = tuiles.filter(pasVuSurDisque), revus = tuiles.filter(surDisque);
  const offre = (d: Disc, premier: boolean, s: Special) => offreDePromo(d, premier, s, c, date);
  const out: Promo[] = [];
  let precedente: Teinte | null = null;
  // la teinte suit la durée de la promo, sans jamais répéter celle de la bande d'avant
  const teinteDe = (s: Special): Teinte => {
    let teinte = PREFEREE[s.portee];
    if (teinte === precedente) teinte = TEINTES[(TEINTES.indexOf(teinte) + 1) % TEINTES.length];
    precedente = teinte;
    return teinte;
  };
  // 1. Pour chaque promo, les films qu'elle touche
  interface Prevue { s: Special; dispo: Disposition; touches: Offre[]; nb: number; min: number; montres: Offre[] }
  const prevues = new Map<string, Prevue>();
  for (const s of c.sp(date)) {
    if (filmSeul(s) || toutLeCatalogue(s)) continue;
    const dispo = disposition(s);
    if (dispo === "affiche") continue; // les films viennent de TMDB (à l'affiche), pas de ta collection : la page les ajoute
    const candidats = [...nouveaux.map((d) => offre(d, true, s)), ...(s.effets.some((e) => e.t === "revoyure") ? revus.map((d) => offre(d, false, s)) : [])];
    let touches = candidats.filter((x) => (x.seul ?? x.points) > x.base).sort((a, b) => (b.seul ?? b.points) - (a.seul ?? a.points) || b.base - a.base);
    // seuils et jours de grâce ne touchent pas un film en particulier : on propose les films qui valent le plus
    if (!touches.length && dispo === "double") touches = nouveaux.map((d) => offre(d, true, s)).sort((a, b) => b.base - a.base);
    const seuil = s.effets.find((e) => e.t === "seuil");
    const nb = seuil && seuil.t === "seuil" ? Math.min(3, Math.max(2, seuil.films)) : NB[dispo];
    prevues.set(s.id, { s, dispo, touches, nb, min: dispo === "serie" ? 0 : dispo === "double" ? 2 : 1, montres: [] });
  }
  // 2. Une affiche ne paraît qu'une fois. D'abord chaque promo reçoit son minimum, en commençant par celles qui ont le moins de choix ;
  //    elle peut emprunter un film aux « meilleures affaires » (jamais à la vedette) pour ne pas disparaître.
  const prises = new Set<string>();
  const libre = (x: Offre) => !deja.has(x.filmId) && !prises.has(x.filmId);
  const empruntable = (x: Offre) => empruntables.has(x.filmId) && !prises.has(x.filmId);
  const prendre = (v: Prevue, x: Offre) => { v.montres.push(x); prises.add(x.filmId); if (empruntables.has(x.filmId)) pris.add(x.filmId); };
  for (const v of [...prevues.values()].sort((a, b) => a.touches.length - b.touches.length)) {
    for (const x of v.touches.filter(libre)) { if (v.montres.length >= v.min) break; prendre(v, x); }
    for (const x of v.touches.filter(empruntable)) { if (v.montres.length >= v.min) break; prendre(v, x); }
  }
  // 3. Ensuite, chaque promo complète sa bande avec des films encore libres, un à la fois chacune pour que les premières ne vident pas tout
  const actives = [...prevues.values()].filter((v) => v.montres.length >= v.min);
  for (let encore = true; encore;) {
    encore = false;
    for (const v of actives) {
      if (v.montres.length >= v.nb) continue;
      const x = v.touches.find(libre);
      if (x) { prendre(v, x); encore = true; }
    }
  }
  // 4. Les bandes, dans l'ordre des promos
  for (const s of c.sp(date)) {
    if (filmSeul(s) || toutLeCatalogue(s)) continue;
    const dispo = disposition(s);
    if (dispo === "affiche") {
      out.push({ special: s, accroche: accroche(s), films: [], restant: ecart(s.fin, date), disposition: dispo, teinte: teinteDe(s), pourquoi: pourquoi(s, 0) });
      continue;
    }
    const v = prevues.get(s.id)!;
    const montres = v.montres;
    // pas de film à te proposer : pas de bande. Les promos s'adaptent à ce que tu as, pas l'inverse.
    if (dispo !== "serie" && montres.length < v.min) continue;
    montres.forEach((x) => deja.add(x.filmId));
    const teinte = teinteDe(s);
    const sg = s.effets.find((e) => e.t === "seuil" || e.t === "serie");
    const jours: JourSerie[] | undefined = dispo === "serie" ? Array.from({ length: ecart(s.fin, s.debut) + 1 }, (_, i) => {
      const dt = new Date(Date.parse(`${s.debut}T00:00:00Z`) + i * JOUR).toISOString().slice(0, 10);
      return { date: dt, etat: jourVus.has(dt) ? "ok" as const : dt === date ? "aujourdhui" as const : dt < date ? "rate" as const : "attente" as const };
    }) : undefined;
    if (jours?.some((j) => j.etat === "rate")) continue; // un jour manqué : la série ne peut plus être complétée, on ne la montre plus
    out.push({
      special: s, accroche: accroche(s), films: montres, total: v.touches.length, restant: ecart(s.fin, date), disposition: dispo, teinte,
      pourquoi: pourquoi(s, dispo === "double" ? montres.length : v.touches.length), bonus: sg && (sg.t === "seuil" || sg.t === "serie") ? sg.bonus : undefined, jours,
    });
  }
  return out;
}

/** Les marathons en cours (tous les films précédents sont à toi, la fin de l'affiche n'est pas passée, la saga n'est pas complète) : une bande chacun. */
function promosSaga(marathons: Marathon[], films: Disc[], entrees: Entree[], g: Gain[], c: Contexte, date: string): Promo[] {
  const out: Promo[] = [];
  for (const m of marathons) {
    if (date < m.debut || date > m.fin) continue;
    const e = etatMarathon(m, films, entrees, g, c, date);
    if (!e || e.complet) continue;
    const special: Special = {
      id: `marathon:${m.sagaId}:${m.debut}`, portee: "evenement", titre: `Marathon ${m.nom}`, court: `Marathon ${m.nom}`, debut: m.debut, fin: m.fin, rare: true, effets: [],
      desc: m.cinema
        ? `Regarde les ${e.etapes.length} films : ${m.avant.length} sur disque, puis ${m.cinema.titre} au cinéma. La cagnotte tombe quand la saga est complète.`
        : `Regarde les ${e.etapes.length} films de la saga d'ici le ${m.fin.slice(8)}/${m.fin.slice(5, 7)}. La cagnotte tombe quand la saga est complète.`,
    };
    out.push({
      special, accroche: `+${e.cagnotte} pts`, films: [], restant: ecart(m.fin, date), disposition: "saga", teinte: "Y",
      pourquoi: m.cinema ? `Tu as déjà tous les films précédents. ${m.cinema.titre} est à l'affiche : ça vaut le coup de tout voir.` : `Tu as les ${e.etapes.length} films de la saga sur tes tablettes : le bon moment pour tout revoir d'un coup.`,
      saga: { nom: m.nom, cagnotte: e.cagnotte, etapes: e.etapes },
    });
  }
  return out;
}

/** La vedette du jour et les meilleures affaires : les films dont les points montent le plus, ceux des promos d'un seul film d'abord. */
function enAvant(offres: Record<string, Offre>, c: Contexte, date: string): { vedette: Offre | null; meilleures: Offre[] } {
  // à points égaux, l'ordre change chaque jour (mais reste le même toute la journée)
  const hasard = (id: string) => { let h = 2166136261; for (const ch of `${date}:${id}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const toutes = Object.values(offres).sort((a, b) => b.points - a.points || b.base - a.base || hasard(a.filmId) - hasard(b.filmId));
  const seuls = new Set(c.sp(date).filter(filmSeul).flatMap((s) => s.effets.map((e) => (e.t === "film" ? e.filmId : ""))));
  const epingles = toutes.filter((o) => seuls.has(o.filmId));
  const ordre = [...epingles, ...toutes.filter((o) => !seuls.has(o.filmId))];
  const vedette = ordre[0] ?? null;
  return { vedette, meilleures: ordre.slice(1, 5) };
}

/** Les films pas encore vus sur disque dont les points montent aujourd'hui, avec toutes les promos cumulées. `base` = sans promo. */
function offresDuJour(films: Disc[], c: Contexte, date: string): Record<string, Offre> {
  const out: Record<string, Offre> = {};
  for (const d of films) {
    if (!pasVuSurDisque(d) || vuRecemment(d, date)) continue;
    const o = optionsDe(d, date, true, c), sans = appliquer(d, o, []).points, avec = appliquer(d, o, c.sp(date));
    if (avec.points > sans) out[d.filmId] = fabriquer(d, sans, avec.points, avec.raisons, date);
  }
  return out;
}

export interface LignePoints { libelle: string; points: number; restant?: number }
export interface PointsDuJour { points: number; base: number; speciaux: string[]; lignes: LignePoints[] }

/** Ce que vaut un film aujourd'hui, pour sa fiche : null s'il est déjà vu sur disque. Un film vu récemment ne reçoit pas de promo.
 *  `lignes` détaille le total : valeur du film, bonus du disque, puis l'apport de chaque promo (leur somme = `points`). */
export function pointsAujourdhui(films: Disc[], filmId: string, now = new Date()): PointsDuJour | null {
  const d = films.find((x) => x.filmId === filmId);
  if (!d || !pasVuSurDisque(d)) return null;
  const c = contexte(films), date = jourLocal(now), o = optionsDe(d, date, true, c);
  const sansBonus = { ...o, bonusFrais: 0, bonusOublie: 0 };
  const valeur = appliquer(d, sansBonus, []).points;
  const lignes: LignePoints[] = [{ libelle: "Valeur du film", points: valeur }];
  if (o.bonusFrais) lignes.push({ libelle: "Disque neuf · vu dans la semaine", points: o.bonusFrais });
  if (o.bonusOublie) lignes.push({ libelle: "Disque oublié · il attendait depuis plus d'un an", points: o.bonusOublie });
  const base = appliquer(d, o, []).points;
  if (vuRecemment(d, date)) return { points: base, base, speciaux: [], lignes };
  const sp = c.sp(date);
  let avant = base;
  sp.forEach((s, i) => {
    const r = appliquer(d, o, sp.slice(0, i + 1));
    if (r.raisons.length > (i === 0 ? 0 : appliquer(d, o, sp.slice(0, i)).raisons.length)) {
      lignes.push({ libelle: s.titre, points: r.points - avant, restant: Math.max(0, ecart(s.fin, date)) });
      avant = r.points;
    }
  });
  const r = appliquer(d, o, sp);
  // un multiplicateur plafonné peut décaler l'arrondi : on garde la somme exacte
  const ecartTotal = r.points - lignes.reduce((t, l) => t + l.points, 0);
  if (ecartTotal && lignes.length > 1) lignes[lignes.length - 1].points += ecartTotal;
  return { points: r.points, base, speciaux: r.raisons, lignes };
}

/** Ce que vaut un film vu au cinéma aujourd'hui, pour sa fiche : PTS_CINEMA, puis l'apport de chaque spécial qui le touche (leur somme = `points`). */
export function pointsSalle(films: Disc[], now = new Date()): PointsDuJour {
  const date = jourLocal(now), sp = contexte(films).sp(date);
  const lignes: LignePoints[] = [{ libelle: "Film vu au cinéma", points: PTS_CINEMA }];
  let avant = PTS_CINEMA;
  sp.forEach((s, i) => {
    const r = appliquerSalle(sp.slice(0, i + 1));
    if (r.raisons.length > (i === 0 ? 0 : appliquerSalle(sp.slice(0, i)).raisons.length)) {
      lignes.push({ libelle: s.titre, points: r.points - avant, restant: Math.max(0, ecart(s.fin, date)) });
      avant = r.points;
    }
  });
  const r = appliquerSalle(sp);
  const ecartTotal = r.points - lignes.reduce((t, l) => t + l.points, 0); // un multiplicateur plafonné peut décaler l'arrondi
  if (ecartTotal && lignes.length > 1) lignes[lignes.length - 1].points += ecartTotal;
  return { points: r.points, base: PTS_CINEMA, speciaux: r.raisons, lignes };
}

/* ——— Marathon de saga ———
 *  La suite d'un film que tu possèdes est au cinéma : regarde TOUS les films de la saga (les précédents sur disque, la suite en salle)
 *  pendant la fenêtre du marathon, et tu touches une cagnotte : le total des points de la saga, au moins 10 par film, au plus 60.
 *  Il faut posséder tous les films précédents : sinon il n'y a pas de marathon. */
export const PTS_MARATHON_PAR_FILM = 10; // marathon avec une sortie en salle
export const PTS_MARATHON_MAX = 60;
export const PTS_MARATHON_MAISON_PAR_FILM = 8; // marathon à la maison, sans cinéma : un peu moins
export const PTS_MARATHON_MAISON_MAX = 50;
export interface Marathon {
  sagaId: number; nom: string;
  cinema?: { tmdbId: number; titre: string; posterPath: string | null }; // la suite au cinéma ; absent = marathon à la maison, tous les films sur disque
  debut: string; fin: string; // fenêtre (AAAA-MM-JJ) : avec le cinéma, de 30 jours avant la sortie à la fin de l'affiche ; à la maison, 2 semaines
  avant: { tmdbId: number; titre: string; posterPath: string | null }[]; // les films sur disque, du plus ancien au plus récent
}
export interface EtapeSaga { tmdbId: number; titre: string; posterPath: string | null; filmId: string | null; cinema: boolean; fait: boolean; date: string | null; points: number }
export interface EtatMarathon { m: Marathon; etapes: EtapeSaga[]; complet: boolean; cagnotte: number; date: string | null }

const dansFenetre = (d: string, m: Marathon) => d >= m.debut && d <= m.fin;

/** Où en est un marathon : null si tu ne possèdes pas tous les films précédents (pas de promo). Sinon chaque étape, et la cagnotte (réelle si complet, sinon estimée avec les points d'aujourd'hui). */
export function etatMarathon(m: Marathon, films: Disc[], entrees: Entree[], g: Gain[], c: Contexte, date: string): EtatMarathon | null {
  const etapes: EtapeSaga[] = [];
  for (const p of m.avant) {
    const d = films.find((t) => t.tmdbId === p.tmdbId && !t.serieId);
    if (!d) return null;
    const vu = (d.dates ?? []).filter((x) => dansFenetre(x, m) && (!d.purchased || x >= d.purchased)).sort()[0] ?? null;
    const pts = vu ? (g.find((x) => x.filmId === d.filmId && x.date === vu)?.points ?? 0) : valeurDuJour(d, date, pasVuSurDisque(d), c).points;
    etapes.push({ tmdbId: p.tmdbId, titre: d.title, posterPath: d.posterPath ?? p.posterPath, filmId: d.filmId, cinema: false, fait: !!vu, date: vu, points: pts });
  }
  if (m.cinema) {
    const ci = m.cinema;
    const e = entrees.filter((x) => x.salle && x.tmdbId === ci.tmdbId && dansFenetre(x.date, m)).sort((a, b) => a.date.localeCompare(b.date))[0];
    const ptsCinema = e ? (g.find((x) => x.salle && x.filmId === e.filmId && x.date === e.date)?.points ?? PTS_CINEMA) : appliquerSalle(c.sp(date)).points;
    etapes.push({ tmdbId: ci.tmdbId, titre: ci.titre, posterPath: ci.posterPath, filmId: null, cinema: true, fait: !!e, date: e?.date ?? null, points: ptsCinema });
  }
  const complet = etapes.every((x) => x.fait);
  const [parFilm, max] = m.cinema ? [PTS_MARATHON_PAR_FILM, PTS_MARATHON_MAX] : [PTS_MARATHON_MAISON_PAR_FILM, PTS_MARATHON_MAISON_MAX];
  const cagnotte = Math.min(max, Math.max(etapes.reduce((t, x) => t + x.points, 0), parFilm * etapes.length));
  return { m, etapes, complet, cagnotte, date: complet ? etapes.map((x) => x.date!).sort().at(-1)! : null };
}

export interface Gain { filmId: string; titre: string; date: string; points: number; raisons: string[]; salle?: boolean; serie?: boolean; cle?: string } // `cle` : identifiant stable du gain, pour figer ses points une fois donnés

/** Une saison de série terminée vaut 1 point par heure (arrondi, au moins 1). Pas de promos, de bonus ni de pénalité pour les séries. */
export const ptsSaison = (minutes: number) => Math.max(1, Math.round(minutes / 60));

/** Les saisons vues du coffret : un gain daté le jour où chacune a été cochée. */
export function gainsSeries(series: Serie[]): Gain[] {
  return series.flatMap((s) => s.seasons
    .filter((x) => s.owned.includes(x.n) && s.seen.includes(x.n) && s.seenDates[String(x.n)])
    .map((x) => ({ filmId: "", titre: `${s.title} · saison ${x.n}`, date: s.seenDates[String(x.n)], points: ptsSaison(x.minutes), raisons: ["série", `${Math.round(x.minutes / 60)} h`], serie: true })));
}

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
  vedette: Offre | null; // le film mis en avant aujourd'hui (celui dont les points montent le plus)
  meilleures: Offre[]; // les meilleures affaires qui suivent, jusqu'à 4
  promos: Promo[]; // une bande par promo en cours, sans film déjà montré plus haut
  montres: string[]; // tous les films déjà affichés (vedette, affaires, bandes) : « Pour ce soir » ne les répète pas
  offres: Record<string, Offre>; // films dont les points montent aujourd'hui, pour les étiquettes sur les cartes
  valeurs: Record<string, number>; // points du premier visionnement, par film
  autres: Special[]; // les promos en vigueur qui n'ont pas de bande (aucun film à montrer) : elles sont quand même annoncées
  speciaux: Special[]; // les promos en vigueur aujourd'hui, des événements au spécial du jour (toujours au moins une)
  demain: Special[]; // les promos qui commencent demain
  cinema: { points: number; base: number; raisons: string[]; special: Special | null }; // ce que vaut un film vu au cinéma aujourd'hui
  recents: Gain[]; // derniers visionnements, du plus récent au plus ancien
  aFiger: Gain[]; // nouveaux gains à enregistrer (la page s'en charge, puis le vide)
  modePromo: Special | null; // un multiplicateur sur tout le catalogue est en cours : bandeau partout, grand bloc à l'accueil
  journal: Gain[]; // les visionnements des 60 derniers jours, gains et pertes (pour le feed)
}

/** Les visionnements hors disque : film qu'on ne possède pas, ou vu avant l'achat du disque (streaming, cinéma, prêt…). */
function horsDisque(films: Disc[], entrees: Entree[]): { e: Entree; possede: boolean }[] {
  const achat = new Map<string, string>(); // film -> plus ancien achat
  const noter = (id: string, d: string) => { if (!achat.has(id) || d < achat.get(id)!) achat.set(id, d); };
  for (const d of films) if (!d.serieId) noter(d.filmId, d.purchased || "");
  return entrees.filter((e) => !achat.has(e.filmId) || e.date < achat.get(e.filmId)!).map((e) => ({ e, possede: achat.has(e.filmId) }));
}

/** Les points de chaque visionnement daté d'un film de la collection, depuis l'achat du disque (séries exclues), spéciaux du jour compris.
 *  Les films vus au cinéma (`entrees` marquées `salle`) rapportent PTS_CINEMA, plus ce que les spéciaux ajoutent : ils ne comptent pas comme visionnement sur disque. */
export function gains(films: Disc[], c: Contexte = contexte(films), entrees: Entree[] = [], marathons: Marathon[] = []): Gain[] {
  const out: Gain[] = [];
  const parJour = new Map<string, number>();
  for (const d of films) {
    if (d.serieId) continue;
    let vus = 0; // visionnements déjà comptés pour ce film
    for (const date of d.dates ?? []) {
      if (d.purchased && date < d.purchased) continue; // vu avant l'achat : pas sur disque
      const r = valeurDuJour(d, date, vus === 0, c);
      out.push({ filmId: d.filmId, titre: d.title, date, points: r.points, raisons: r.raisons, cle: `film:${d.filmId}:${date}:${vus}` });
      parJour.set(date, (parJour.get(date) ?? 0) + 1);
      vus++;
    }
  }
  for (const [date, n] of parJour) {
    const b = bonusSeuil(c.sp(date), n);
    if (b) out.push({ filmId: "", titre: b.titre, date, points: b.points, raisons: [`${n} films ce jour-là`], cle: `seuil:${date}` });
  }
  const jours = new Set(parJour.keys());
  for (const date of jours) {
    const b = bonusSerie(c.sp(date), date, jours);
    if (b) out.push({ filmId: "", titre: b.titre, date, points: b.points, raisons: ["série complétée"], cle: `serie-jours:${date}` });
  }
  for (const { e } of horsDisque(films, entrees)) {
    if (!e.salle) continue;
    const r = appliquerSalle(c.sp(e.date));
    out.push({ filmId: e.filmId, titre: e.titre, date: e.date, points: r.points, raisons: ["au cinéma", ...r.raisons], salle: true, cle: `salle:${e.filmId}:${e.date}` });
  }
  for (const m of marathons) { // la cagnotte tombe le jour où le dernier film de la saga est vu
    const et = etatMarathon(m, films, entrees, out, c, m.fin);
    if (et?.complet) out.push({ filmId: "", titre: `Marathon ${m.nom}`, date: et.date!, points: et.cagnotte, raisons: ["saga complète"], cle: `marathon:${m.nom}:${m.debut}` });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Revoyures récentes hors disque (streaming, prêt…) d'un film déjà vu : −5, ou −3 si la dernière fois remonte à plus d'un an.
 *  Une première écoute ne coûte rien, où qu'elle ait lieu : on doit pouvoir découvrir des films. Le cinéma ne coûte jamais rien. Un jour de grâce efface les pertes. */
export function pertes(films: Disc[], entrees: Entree[], now = new Date(), c: Contexte = contexte(films)): Gain[] {
  const depuis = new Date(now.getTime() - JOURS_PERTE * JOUR).toISOString().slice(0, 10);
  const dates = new Map<string, string[]>(); // toutes les fois où chaque film a été vu, où que ce soit
  for (const e of entrees) dates.set(e.filmId, [...(dates.get(e.filmId) ?? []), e.date]);
  const out: Gain[] = [];
  for (const { e } of horsDisque(films, entrees)) {
    if (e.date <= depuis || e.salle || aGrace(c.sp(e.date))) continue;
    const avant = (dates.get(e.filmId) ?? []).filter((d) => d < e.date).sort().pop();
    if (!avant) continue; // première écoute : 0
    const jours = Math.round((Date.parse(e.date) - Date.parse(avant)) / JOUR);
    const ancien = jours > JOURS_ANCIEN;
    out.push({ filmId: e.filmId, titre: e.titre, date: e.date, points: ancien ? PTS_AILLEURS_ANCIEN : PTS_AILLEURS, raisons: [ancien ? "revu, plus d'un an après" : "déjà vu"], cle: `ailleurs:${e.filmId}:${e.date}` });
  }
  return out;
}

/** Points déjà donnés, gardés tels quels : { points, raisons } par `cle`. */
export type PointsFiges = Map<string, { points: number; raisons: string[] }>;

export function jeu(films: Disc[], entrees: Entree[] = [], now = new Date(), marathons: Marathon[] = [], series: Serie[] = [], fige: PointsFiges = new Map()): Jeu {
  const c = contexte(films), auj = jourLocal(now), dem = jourLocal(new Date(now.getTime() + JOUR));
  // Les points déjà donnés ne bougent plus : si la promo, la collection ou tes goûts changent ensuite, un gain connu garde sa valeur.
  // Ce qui est nouveau est gardé dans `aFiger` (la page l'enregistre).
  const aFiger: Gain[] = [];
  const figer = (l: Gain[]) => l.map((x) => {
    if (!x.cle) return x;
    const f = fige.get(x.cle);
    if (!f) { aFiger.push(x); return x; }
    return { ...x, points: f.points, raisons: f.raisons };
  });
  const g = figer(gains(films, c, entrees, marathons)), p = figer(pertes(films, entrees, now, c)), sg = gainsSeries(series);
  const perdu = p.reduce((a, x) => a + x.points, 0);
  // Le total ne descend jamais sous 0, jour après jour : une perte ne peut pas creuser un trou, et les points gagnés ensuite comptent en entier.
  let points = 0;
  for (const x of [...g, ...sg, ...p].sort((a, b) => a.date.localeCompare(b.date) || b.points - a.points)) points = Math.max(0, points + x.points);
  const depuis = new Date(now.getTime() - 7 * JOUR).toISOString().slice(0, 10);
  const tout = [...g, ...sg, ...p].sort((a, b) => b.date.localeCompare(a.date));
  const offres = offresDuJour(films, c, auj), { vedette, meilleures } = enAvant(offres, c, auj);
  const montres = new Set([vedette, ...meilleures].flatMap((o) => (o ? [o.filmId] : [])));
  const pris = new Set<string>(); // films des « meilleures affaires » cédés à une promo qui n'aurait eu aucune affiche
  const promos = [...promosDuJour(films, c, auj, montres, new Set(g.filter((x) => x.filmId && !x.salle).map((x) => x.date)), new Set(meilleures.map((o) => o.filmId)), pris), ...promosSaga(marathons, films, entrees, g, c, auj)];
  return {
    points, visionnements: g.filter((x) => x.filmId && !x.salle).length, cinema: { ...appliquerSalle(c.sp(auj)), base: PTS_CINEMA, special: cinemaDe(c.sp(auj)) ?? null }, perdu, semaine: tout.filter((x) => x.date > depuis).reduce((a, x) => a + x.points, 0),
    niveau: niveau(points), recents: tout.slice(0, 6), aFiger, modePromo: c.sp(auj).find(toutLeCatalogue) ?? null, journal: tout.filter((x) => (x.filmId || x.serie) && x.date > jourLocal(new Date(now.getTime() - 60 * JOUR))), aujourdhui: auj, vedette, meilleures: meilleures.filter((o) => !pris.has(o.filmId)), promos, montres: [...montres], offres, valeurs: Object.fromEntries(c.val),
    autres: c.sp(auj).filter((x) => !filmSeul(x) && !toutLeCatalogue(x) && !promos.some((p) => p.special.id === x.id) && !x.effets.some((e) => e.t === "serie")),
    speciaux: c.sp(auj), demain: c.sp(dem).filter((s) => s.debut === dem), // seulement ce qui commence demain
  };
}
