import { rng, shuffle } from "./suggest";
import type { Disc } from "./types";

/** Spéciaux : des promotions de durées différentes, qui se superposent.
 *   - du jour (24 h), toujours au moins une, parfois deux, parfois une grosse promo ;
 *   - de 3 jours, de 2 semaines et du mois, plus douces, qui donnent un fil conducteur ;
 *   - des événements du calendrier (Black Friday, Halloween, Noël…) qui changent le thème de tout.
 *  Rien n'est stocké : le tirage dépend seulement de la date (et de ta collection au début de la promo).
 *  Les points sont recalculés depuis le journal Letterboxd, donc un film vu pendant une promo en profite toujours. */

const JOUR = 864e5;
const PTS_OUBLIE_JOURS = 180;
/** Un film vu au cinéma : peu, parce que le but est de dépenser le moins possible. Les spéciaux « cinéma » le boostent. */
export const PTS_CINEMA = 5;

export type Critere = "genre" | "format" | "decennie" | "realisateur" | "court" | "long" | "oublie" | "coffret" | "classique" | "decouverte" | "annee" | "recent" | "noel";

export type Effet =
  | { t: "film"; filmId: string; x?: number; plus?: number; fixe?: number } // un film précis
  | { t: "filtre"; c: Critere; v?: string | number; plus: number } // tous les films qui répondent au critère
  | { t: "mult"; x: number } // tout vaut x fois plus
  | { t: "revoyure"; x: number } // les revoyures valent x fois plus
  | { t: "frais"; x: number } // le bonus « disque neuf » vaut x fois plus
  | { t: "seuil"; films: number; bonus: number } // au moins N films dans la journée : bonus
  | { t: "serie"; jours: number; bonus: number } // un film sur disque chaque jour de la promo : bonus le dernier jour
  | { t: "grace" } // aucun point perdu pour un film vu ailleurs
  | { t: "anniv"; jour: string; an: number; plus: number; jalon: number } // anniversaire de sortie (MM-JJ) : +plus, +jalon si l'âge est un multiple de 5
  | { t: "pays"; zone: "quebec" | "canada"; x: number } // les films québécois (ou canadiens, québécois compris) valent x fois plus
  | { t: "cinema"; pts: number }; // un film vu au cinéma vaut `pts` au lieu de PTS_CINEMA

export type Portee = "jour" | "3j" | "2s" | "mois" | "evenement";

export interface Special {
  id: string;
  portee: Portee;
  titre: string; // « Journée 4K »
  court: string; // étiquette pour l'historique : « Journée 4K +3 »
  desc: string;
  debut: string; // AAAA-MM-JJ
  fin: string; // AAAA-MM-JJ, inclus
  rare: boolean; // grosse promo : mise en avant
  effets: Effet[];
}

interface Ctx { date: string; pool: Disc[]; nonVus: Disc[]; val: Map<string, number>; rand: () => number }
type Brouillon = Pick<Special, "titre" | "court" | "desc" | "effets">;
/** `k` : échelle de la promo selon sa durée (1 pour un jour, moins pour une promo qui dure). */
/** Les jours jusqu'à celui-ci gardent leur ancien tirage ; à partir du lendemain, les nouvelles règles s'appliquent (3 promos par jour, soirée cinéma de 3 jours). */
const DERNIER_JOUR_ANCIEN = "2026-12-18", NOUVEAU_TIRAGE = "2026-12-19";
interface Def { cle: string; poids: number; portees: Portee[]; rare?: boolean; jusqu?: string; depuis?: string; // premier et dernier jour où ce tirage existe : les jours déjà vécus gardent leur promo
  faire: (c: Ctx, k: number) => Brouillon | null }

// ——— Outils ———
const graine = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const choisir = <T,>(l: T[], rand: () => number): T | null => (l.length ? l[Math.floor(rand() * l.length)] : null);
const jourNum = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / JOUR);
const dateDe = (n: number) => new Date(n * JOUR).toISOString().slice(0, 10);
const ajouter = (date: string, n: number) => dateDe(jourNum(date) + n);
const jourSemaine = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const compter = (l: string[]) => l.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const plusieurs = (m: Map<string, number>, min = 2) => { const l = [...m].filter(([, n]) => n >= min).map(([k]) => k); return l.length ? l : [...m.keys()]; };
const decennieDe = (y: number) => Math.floor(y / 10) * 10;
const formatsDe = (d: Disc) => (d.copies ?? [d]).map((c) => c.format);
const JOURS_ARRIVAGE = 30;
const plusAncien = (c: Ctx) => [...c.nonVus].filter((d) => d.purchased).sort((a, b) => a.purchased.localeCompare(b.purchased))[0] ?? null;
const unFilm = (c: Ctx) => choisir(c.nonVus.length ? c.nonVus : c.pool, c.rand);
const valDe = (c: Ctx, d: Disc) => c.val.get(d.filmId) ?? 5;
const P = (n: number, k: number) => Math.max(1, Math.round(n * k)); // bonus en points, au moins 1
const X = (x: number, k: number) => Math.round((1 + (x - 1) * k) * 100) / 100; // multiplicateur adouci pour les longues promos
const fr = (n: number) => String(n).replace(".", ",");
const TOUTES: Portee[] = ["jour", "3j", "2s", "mois"];
const filtre = (c: Critere, plus: number, v?: string | number): Effet => ({ t: "filtre", c, v, plus });

// ——— Promos qui se tirent au hasard ———
const CINEMA_POIDS_LONG = 4, CINEMA_POIDS_SOIR = 3;
const DEFS: Def[] = [
  // Un film précis
  { cle: "film-double", poids: 5, portees: ["jour"], faire: (c) => { const f = unFilm(c); if (!f) return null; const v = valDe(c, f); return { titre: `${f.title} double ses points`, court: "Film du jour ×2", desc: `Regarde-le aujourd'hui : ${v} pts deviennent ${v * 2}.`, effets: [{ t: "film", filmId: f.filmId, x: 2 }] }; } },
  { cle: "film-plus", poids: 5, portees: ["jour", "3j"], faire: (c, k) => { const f = unFilm(c); if (!f) return null; const v = valDe(c, f), n = P(3, k); return { titre: `${f.title} : +${n} pts`, court: `Film en vedette +${n}`, desc: `Pendant la promo : ${v} pts deviennent ${v + n}.`, effets: [{ t: "film", filmId: f.filmId, plus: n }] }; } },
  { cle: "jackpot", poids: 2, portees: ["jour"], rare: true, faire: (c) => { const f = unFilm(c); if (!f) return null; return { titre: `Jackpot : ${f.title}`, court: "Jackpot", desc: "Un seul film vaut 20 pts aujourd'hui, peu importe son rang.", effets: [{ t: "film", filmId: f.filmId, fixe: 20 }] }; } },
  // Un type de film
  { cle: "genre", poids: 4, portees: TOUTES, faire: (c, k) => { const g = choisir(plusieurs(compter(c.pool.flatMap((d) => d.genres))), c.rand); const n = P(2, k); return g ? { titre: `Cinéma ${g}`, court: `${g} +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur chaque film ${g}.`, effets: [filtre("genre", n, g)] } : null; } },
  { cle: "format", poids: 3, portees: TOUTES, faire: (c, k) => { const f = choisir([...new Set(c.pool.flatMap(formatsDe))], c.rand); if (!f) return null; const nom = f === "4K UHD" ? "4K" : f, n = P(3, k); return { titre: `Passion ${nom}`, court: `${nom} +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films que tu as en ${f}.`, effets: [filtre("format", n, f)] }; } },
  { cle: "realisateur", poids: 3, portees: TOUTES, faire: (c, k) => { const r = choisir(plusieurs(compter(c.pool.map((d) => d.director).filter(Boolean)), 2).filter((n) => c.pool.filter((d) => d.director === n).length >= 2), c.rand); const n = P(3, k); return r ? { titre: `Carte blanche à ${r}`, court: `${r} +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur chaque film de ${r}.`, effets: [filtre("realisateur", n, r)] } : null; } },
  { cle: "decennie", poids: 3, portees: TOUTES, faire: (c, k) => { const x = choisir([...new Set(c.pool.filter((d) => d.year > 0).map((d) => decennieDe(d.year)))], c.rand); const n = P(2, k); return x === null ? null : { titre: `Années ${x}`, court: `Années ${x} +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films des années ${x}.`, effets: [filtre("decennie", n, x)] }; } },
  { cle: "court", poids: 3, portees: TOUTES, faire: (c, k) => { const n = P(2, k); return c.pool.some((d) => d.runtime > 0 && d.runtime < 100) ? { titre: "Soirées courtes", court: `Courts +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films de moins de 1 h 40.`, effets: [filtre("court", n)] } : null; } },
  { cle: "long", poids: 3, portees: TOUTES, faire: (c, k) => { const n = P(3, k); return c.pool.some((d) => d.runtime >= 150) ? { titre: "Grand écran", court: `Longs +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films de plus de 2 h 30.`, effets: [filtre("long", n)] } : null; } },
  { cle: "classiques", poids: 3, portees: TOUTES, faire: (c, k) => { const n = P(3, k); return c.pool.some((d) => d.year > 0 && d.year < 1980) ? { titre: "Classiques", court: `Classiques +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films d'avant 1980.`, effets: [filtre("classique", n)] } : null; } },
  { cle: "coffret", poids: 3, portees: TOUTES, faire: (c, k) => { const n = P(2, k); return c.pool.some((d) => (d.copies ?? []).some((x) => x.nbFilms > 1)) ? { titre: "Temps des coffrets", court: `Coffret +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur les films qui viennent d'un coffret ou d'une compilation.`, effets: [filtre("coffret", n)] } : null; } },
  // L'état de ta pile
  { cle: "oublies", poids: 4, portees: TOUTES, faire: (c, k) => { const n = P(4, k); return c.nonVus.some((d) => d.purchased && Date.parse(c.date) - Date.parse(d.purchased) >= PTS_OUBLIE_JOURS * JOUR) ? { titre: "Les oubliés", court: `Les oubliés +${n}`, desc: `+${n} pts sur les disques qui attendent depuis plus de 6 mois.`, effets: [filtre("oublie", n)] } : null; } },
  { cle: "decouverte", poids: 4, portees: TOUTES, faire: (c, k) => { const n = P(2, k); return c.nonVus.length ? { titre: "Découverte", court: `Découverte +${n}`, desc: `+${n} pt${n > 1 ? "s" : ""} sur un film que tu vois pour la première fois.`, effets: [filtre("decouverte", n)] } : null; } },
  { cle: "revoyure", poids: 3, portees: TOUTES, faire: (_c, k) => { const x = X(3, k); return { titre: "Temps de revoyure", court: `Revoyure ×${fr(x)}`, desc: `Une revoyure vaut ${Math.round(5 * x)} pts au lieu de 5.`, effets: [{ t: "revoyure", x }] }; } },
  { cle: "frais", poids: 3, portees: TOUTES, faire: (_c, k) => { const x = X(2, k); return { titre: "Sorti de l'emballage", court: `Disque neuf ×${fr(x)}`, desc: `Un disque neuf regardé dans sa première semaine rapporte +${Math.round(5 * x)} au lieu de +5.`, effets: [{ t: "frais", x }] }; } },
  { cle: "anniversaire", poids: 3, portees: ["jour"], jusqu: DERNIER_JOUR_ANCIEN, faire: () => null }, // l'ancien « Ils ont N ans » est remplacé par l'anniversaire exact (événement du calendrier) ; sa place dans l'urne reste jusqu'au 18 décembre, pour que les promos déjà vécues ne changent pas
  // Un arrivage, le plus vieux de la pile, une série de jours
  { cle: "arrivages", poids: 3, portees: TOUTES, faire: (c, k) => { const n = P(3, k); return c.pool.some((d) => d.purchased && Date.parse(c.date) - Date.parse(d.purchased) <= JOURS_ARRIVAGE * JOUR) ? { titre: "Fraîchement arrivés", court: `Arrivages +${n}`, desc: `+${n} pts sur les disques achetés dans les ${JOURS_ARRIVAGE} derniers jours.`, effets: [filtre("recent", n)] } : null; } },
  { cle: "plus-ancien", poids: 3, portees: ["jour", "3j"], faire: (c) => { const f = plusAncien(c); if (!f) return null; const mois = Math.floor((Date.parse(c.date) - Date.parse(f.purchased)) / (30 * JOUR)); return { titre: "Le plus ancien de ta pile", court: "Le plus ancien ×2", desc: `${f.title} attend depuis ${mois > 0 ? `${mois} mois` : "longtemps"} : il double ses points.`, effets: [{ t: "film", filmId: f.filmId, x: 2 }] }; } },
  { cle: "serie-3j", poids: 4, portees: ["3j"], faire: () => ({ titre: "3 jours de suite", court: "Série de 3 jours", desc: "Regarde un film sur disque chaque jour pendant 3 jours : +10 pts à la fin.", effets: [{ t: "serie", jours: 3, bonus: 10 }] }) },
  // Des seuils dans la journée
  { cle: "seuil-2", poids: 3, portees: ["jour"], faire: () => ({ titre: "Séance double", court: "Séance double", desc: "Regarde 2 films aujourd'hui : +10 pts.", effets: [{ t: "seuil", films: 2, bonus: 10 }] }) },
  { cle: "seuil-3", poids: 2, portees: ["jour"], faire: () => ({ titre: "Triple programme", court: "Triple programme", desc: "Regarde 3 films aujourd'hui : +15 pts.", effets: [{ t: "seuil", films: 3, bonus: 15 }] }) },
  // Un coup de pouce sur tout, doux, pour les promos de plusieurs jours
  { cle: "coup-de-pouce", poids: 3, portees: ["3j", "2s"], faire: (_c, k) => { const x = X(1.5, k); return { titre: "Coup de pouce", court: `Points ×${fr(x)}`, desc: `Tout ce que tu regardes vaut ${fr(x)} fois plus de points.`, effets: [{ t: "mult", x }] }; } },
  { cle: "grace", poids: 3, portees: ["jour", "3j"], rare: true, faire: () => ({ titre: "Jours de grâce", court: "Jour de grâce", desc: "Un film vu ailleurs que sur disque ne te coûte aucun point.", effets: [{ t: "grace" }] }) },
  // Les grosses promos du jour
  { cle: "double", poids: 3, portees: ["jour"], rare: true, faire: () => ({ titre: "Double points", court: "Points ×2", desc: "Tout ce que tu regardes aujourd'hui vaut le double.", effets: [{ t: "mult", x: 2 }] }) },
  // Le cinéma : un coup de pouce rare sur les sorties en salle. S'ajoute aux autres promos du moment.
  { cle: "cinema", poids: CINEMA_POIDS_LONG, portees: ["3j", "2s"], faire: () => ({ titre: "Sortie au cinéma", court: "Cinéma 25 pts", desc: `Un film vu en salle vaut 25 pts au lieu de ${PTS_CINEMA}. Prends ton billet.`, effets: [{ t: "cinema", pts: 25 }] }) },
  { cle: "cinema-soir", poids: CINEMA_POIDS_SOIR, portees: ["jour"], rare: true, jusqu: DERNIER_JOUR_ANCIEN, faire: () => ({ titre: "Soirée cinéma", court: "Cinéma 30 pts", desc: `Un film vu en salle aujourd'hui vaut 30 pts au lieu de ${PTS_CINEMA}.`, effets: [{ t: "cinema", pts: 30 }] }) },
  // la soirée cinéma dure 3 jours : le temps de se préparer
  { cle: "cinema-soir", poids: CINEMA_POIDS_SOIR, portees: ["3j"], depuis: NOUVEAU_TIRAGE, faire: () => ({ titre: "Soirée cinéma", court: "Cinéma 30 pts", desc: `Un film vu en salle pendant ces 3 jours vaut 30 pts au lieu de ${PTS_CINEMA}. Prends ton billet.`, effets: [{ t: "cinema", pts: 30 }] }) },
  { cle: "weekend", poids: 12, portees: ["jour"], rare: true, faire: (c) => [0, 6].includes(jourSemaine(c.date)) ? { titre: "Week-end cinéma", court: "Week-end ×1,5", desc: "Tout vaut une fois et demie plus de points.", effets: [{ t: "mult", x: 1.5 }] } : null },
];

// ——— Événements du calendrier ———
interface Evenement { cle: string; titre: string; court: string; desc: string; effets: Effet[]; plage: (date: string) => [string, string] | null }

const fixe = (debut: string, fin: string) => (date: string): [string, string] | null => {
  const an = date.slice(0, 4);
  return date >= `${an}-${debut}` && date <= `${an}-${fin}` ? [`${an}-${debut}`, `${an}-${fin}`] : null;
};
/** Black Friday : le vendredi après le 4ᵉ jeudi de novembre, jusqu'au lundi. */
const blackFriday = (date: string): [string, string] | null => {
  const an = Number(date.slice(0, 4));
  const premier = jourSemaine(`${an}-11-01`); // 0 = dimanche
  const jeudi4 = 1 + ((4 - premier + 7) % 7) + 21;
  const debut = ajouter(`${an}-11-${String(jeudi4).padStart(2, "0")}`, 1);
  return date >= debut && date <= ajouter(debut, 3) ? [debut, ajouter(debut, 3)] : null;
};
const vendredi13 = (date: string): [string, string] | null => (date.slice(8) === "13" && jourSemaine(date) === 5 ? [date, date] : null);

const EVENEMENTS: Evenement[] = [
  { cle: "nouvel-an", titre: "Nouvelle année", court: "Nouvelle année ×1,5", desc: "Tout vaut une fois et demie plus de points pour bien partir l'année.", effets: [{ t: "mult", x: 1.5 }], plage: fixe("01-01", "01-07") },
  { cle: "saint-valentin", titre: "Saint-Valentin", court: "Saint-Valentin +4", desc: "+4 pts sur les films romantiques.", effets: [filtre("genre", 4, "Romance")], plage: fixe("02-10", "02-14") },
  { cle: "vendredi-13", titre: "Vendredi 13", court: "Vendredi 13 +5", desc: "+5 pts sur l'horreur, +3 sur les thrillers.", effets: [filtre("genre", 5, "Horreur"), filtre("genre", 3, "Thriller")], plage: vendredi13 },
  { cle: "quatre-mai", titre: "4 mai : science-fiction", court: "4 mai +4", desc: "+4 pts sur la science-fiction, pour une journée seulement.", effets: [filtre("genre", 4, "Science-Fiction")], plage: fixe("05-04", "05-04") },
  { cle: "saint-jean", titre: "Congé de la Saint-Jean", court: "Québécois ×1,5", desc: "Les films québécois valent une fois et demie plus de points.", effets: [{ t: "pays", zone: "quebec", x: 1.5 }], plage: fixe("06-23", "06-24") },
  { cle: "canada", titre: "Congé du 1er juillet", court: "Canadiens ×1,5", desc: "Les films canadiens, québécois compris, valent une fois et demie plus de points.", effets: [{ t: "pays", zone: "canada", x: 1.5 }], plage: fixe("06-30", "07-01") },
  { cle: "rentree", titre: "La rentrée", court: "Rentrée +3", desc: "+3 pts sur un film que tu vois pour la première fois.", effets: [filtre("decouverte", 3)], plage: fixe("09-01", "09-07") },
  { cle: "halloween", titre: "Halloween", court: "Halloween +4", desc: "+4 pts sur l'horreur, +2 sur les thrillers et le fantastique.", effets: [filtre("genre", 4, "Horreur"), filtre("genre", 2, "Thriller"), filtre("genre", 2, "Fantastique")], plage: fixe("10-24", "10-31") },
  { cle: "black-friday", titre: "Black Friday", court: "Black Friday ×2", desc: "Tout ce que tu regardes vaut le double, du vendredi au lundi.", effets: [{ t: "mult", x: 2 }], plage: blackFriday },
  { cle: "noel", titre: "Temps des fêtes", court: "Noël +5", desc: "+5 pts sur les films de Noël, +3 sur la famille et l'animation, +2 sur le fantastique.", effets: [filtre("noel", 5), filtre("genre", 3, "Familial"), filtre("genre", 3, "Animation"), filtre("genre", 2, "Fantastique")], plage: fixe("12-20", "12-26") },
  { cle: "grand-revoir", titre: "Le grand revoir", court: "Grand revoir", desc: "Les revoyures valent le triple, et 3 films dans la journée rapportent +20 pts.", effets: [{ t: "revoyure", x: 3 }, { t: "seuil", films: 3, bonus: 20 }], plage: fixe("12-27", "12-31") },
  { cle: "anniversaire-cinema", titre: "Anniversaire du cinéma", court: "Anniversaire +5", desc: "Le 28 décembre 1895, les frères Lumière projetaient leurs premiers films. +5 pts sur les films d'avant 1980.", effets: [filtre("classique", 5)], plage: fixe("12-28", "12-28") },
];

// ——— Assemblage ———
const ECHELLE: Record<Portee, number> = { jour: 1, "3j": 0.67, "2s": 0.4, mois: 0.25, evenement: 1 };
const EXCLUSIFS = new Set<Effet["t"]>(["mult", "seuil", "serie", "grace", "cinema"]); // un seul de ces types à la fois, sinon ça devient trop gros
const sig = (e: Effet) => (e.t === "filtre" ? `f:${e.c}:${e.v ?? ""}` : e.t === "pays" ? `p:${e.zone}` : e.t === "anniv" ? `a:${e.jour}` : e.t === "film" ? `m:${e.filmId}` : e.t);

/** Le bloc de 2 semaines (du lundi au dimanche suivant) qui contient cette date. */
export function blocDeuxSemaines(date: string): { debut: string; fin: string } {
  const s2 = Math.floor((jourNum(date) + 3) / 14) * 14 - 3;
  return { debut: dateDe(s2), fin: dateDe(s2 + 13) };
}

/** Les blocs de temps dans lesquels une promo peut tomber : le jour, 3 jours, 2 semaines (du lundi au dimanche), le mois. */
function blocs(date: string): { portee: Portee; debut: string; fin: string; proba: number }[] {
  const n = jourNum(date);
  const t3 = Math.floor(n / 3) * 3;
  const s2 = Math.floor((n + 3) / 14) * 14 - 3; // les blocs de 2 semaines commencent un lundi
  const nouveau = date >= NOUVEAU_TIRAGE; // toujours une promo du mois, une de 2 semaines et une du jour : au moins 3 par jour
  const mois = date.slice(0, 8) + "01";
  const finMois = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0)).toISOString().slice(0, 10);
  return [
    { portee: "mois", debut: mois, fin: finMois, proba: nouveau ? 1 : 0.5 },
    { portee: "2s", debut: dateDe(s2), fin: dateDe(s2 + 13), proba: nouveau ? 1 : 0.4 },
    { portee: "3j", debut: dateDe(t3), fin: dateDe(t3 + 2), proba: 0.3 },
    { portee: "jour", debut: date, fin: date, proba: 1 },
  ];
}

/** L'anniversaire de sortie d'un film de ta collection (5 ans et plus) : une promo du calendrier, jamais laissée au hasard. */
function anniversaireDuJour(date: string, pool: Disc[]): Special | null {
  const jour = date.slice(5), an = Number(date.slice(0, 4));
  const age = (d: Disc) => an - Number(d.sortie!.slice(0, 4));
  const l = pool.filter((d) => d.sortie && d.sortie.slice(5, 10) === jour && age(d) >= 5).sort((x, y) => age(y) - age(x));
  if (!l.length) return null;
  const noms = l.slice(0, 2).map((d) => `${d.title} (${age(d)} ans)`).join(" et ");
  return { id: "evenement:anniversaire", portee: "evenement", titre: "Joyeux anniversaire", court: "Anniversaire +5", desc: `Aujourd'hui, ${noms}${l.length > 2 ? ` et ${l.length - 2} autre${l.length > 3 ? "s" : ""}` : ""} fête${l.length > 1 ? "nt" : ""} l'anniversaire de sa sortie : +5 pts, +10 pour un chiffre rond (5, 10, 15 ans…).`, debut: date, fin: date, rare: true, effets: [{ t: "anniv", jour, an, plus: 5, jalon: 10 }] };
}

/** Spéciaux en vigueur un jour donné (AAAA-MM-JJ), des événements du calendrier au spécial du jour. Toujours au moins un. */
export function speciauxDuJour(date: string, films: Disc[], val: Map<string, number>): Special[] {
  const tuiles = films.filter((d) => !d.serieId);
  const tous: Special[] = [];

  for (const ev of EVENEMENTS) {
    const p = ev.plage(date);
    if (p) tous.push({ id: `evenement:${ev.cle}`, portee: "evenement", titre: ev.titre, court: ev.court, desc: ev.desc, debut: p[0], fin: p[1], rare: true, effets: ev.effets });
  }

  const anniv = anniversaireDuJour(date, tuiles.filter((d) => !d.purchased || d.purchased <= date));
  if (anniv) tous.push(anniv);

  for (const b of blocs(date)) {
    // la collection telle qu'elle était au début de la promo : le contenu de la promo reste le même pendant toute sa durée
    const pool = tuiles.filter((d) => !d.purchased || d.purchased <= b.debut);
    const nonVus = pool.filter((d) => !(d.dates ?? []).some((x) => x < b.debut && (!d.purchased || x >= d.purchased)));
    const rand = rng(graine(`${b.portee}:${b.debut}`));
    const ctx: Ctx = { date: b.debut, pool, nonVus, val, rand };
    const tirer = (rare: boolean) => {
      const urne = DEFS.filter((d) => (!d.jusqu || b.debut <= d.jusqu) && (!d.depuis || b.debut >= d.depuis) && d.portees.includes(b.portee) && (b.portee !== "jour" || !!d.rare === rare)).flatMap((d) => Array<Def>(d.poids).fill(d));
      for (const def of shuffle(urne, rand)) {
        const s = def.faire(ctx, ECHELLE[b.portee]);
        if (!s || tous.some((x) => x.id === `${b.portee}:${def.cle}`)) continue;
        tous.push({ ...s, id: `${b.portee}:${def.cle}`, portee: b.portee, debut: b.debut, fin: b.fin, rare: rare || (b.portee === "jour" && !!def.rare) });
        return;
      }
    };
    if (rand() >= b.proba && b.portee !== "jour") continue;
    tirer(false);
    if (b.portee === "jour") { if (rand() < 0.15) tirer(false); if (rand() < 0.2) tirer(true); }
  }

  // Cohérence : pas deux multiplicateurs, deux seuils ou deux jours de grâce ; pas deux fois le même critère. Les événements passent d'abord.
  const consolider = (): Special[] => {
    const out: Special[] = [];
    const vus = new Set<string>(), exclusifs = new Set<Effet["t"]>();
    for (const s of tous) {
      const ex = s.effets.map((e) => e.t).filter((t) => EXCLUSIFS.has(t));
      if (ex.some((t) => exclusifs.has(t)) || s.effets.some((e) => vus.has(sig(e)))) continue;
      ex.forEach((t) => exclusifs.add(t));
      s.effets.forEach((e) => vus.add(sig(e)));
      out.push(s);
    }
    return out;
  };
  let choisis = consolider();
  // Au moins 3 promos par jour : si le tirage n'en a pas donné assez (promo impossible avec ta collection, règle exclusive), on tire d'autres promos du jour
  for (let k = 1; date >= NOUVEAU_TIRAGE && choisis.length < 3 && k <= 6; k++) {
    const pool = tuiles.filter((d) => !d.purchased || d.purchased <= date);
    const nonVus = pool.filter((d) => !(d.dates ?? []).some((x) => x < date && (!d.purchased || x >= d.purchased)));
    const rand = rng(graine(`sup${k}:${date}`));
    const ctx: Ctx = { date, pool, nonVus, val, rand };
    const urne = DEFS.filter((d) => (!d.jusqu || date <= d.jusqu) && (!d.depuis || date >= d.depuis) && d.portees.includes("jour") && !d.rare).flatMap((d) => Array<Def>(d.poids).fill(d));
    for (const def of shuffle(urne, rand)) {
      const sp = def.faire(ctx, ECHELLE.jour);
      if (!sp || tous.some((x) => x.id === `jour:${def.cle}`)) continue;
      tous.push({ ...sp, id: `jour:${def.cle}`, portee: "jour", debut: date, fin: date, rare: false });
      break;
    }
    choisis = consolider();
  }
  if (!choisis.some((s) => s.portee === "jour") && choisis.length === 0) {
    choisis.push({ id: "jour:double", portee: "jour", titre: "Double points", court: "Points ×2", desc: "Tout ce que tu regardes aujourd'hui vaut le double.", debut: date, fin: date, rare: true, effets: [{ t: "mult", x: 2 }] });
  }
  // Au plus 4 promos : on garde les événements et le spécial du jour, on retire d'abord les plus longues, plus douces.
  for (const portee of ["mois", "2s", "3j"] as Portee[]) {
    while (choisis.length > 4) { const i = choisis.findIndex((s) => s.portee === portee); if (i < 0) break; choisis.splice(i, 1); }
  }
  while (choisis.length > 4) { const i = choisis.map((s) => s.portee).lastIndexOf("jour"); if (i < 0) break; choisis.splice(i, 1); }
  const ordre: Record<Portee, number> = { evenement: 0, mois: 1, "2s": 2, "3j": 3, jour: 4 };
  return choisis.sort((a, b) => ordre[a.portee] - ordre[b.portee]);
}

/** Québécois : « quebec ». Canadien : production canadienne, québécois compris. */
const dePays = (d: Disc, zone: "quebec" | "canada") => !!d.quebec || (zone === "canada" && (d.pays ?? []).includes("CA"));

const correspond = (e: Extract<Effet, { t: "filtre" }>, d: Disc, date: string, premier: boolean): boolean => {
  switch (e.c) {
    case "genre": return d.genres.includes(String(e.v));
    case "format": return formatsDe(d).some((f) => f === e.v);
    case "decennie": return d.year > 0 && decennieDe(d.year) === e.v;
    case "realisateur": return d.director === e.v;
    case "court": return d.runtime > 0 && d.runtime < 100;
    case "long": return d.runtime >= 150;
    case "classique": return d.year > 0 && d.year < 1980;
    case "coffret": return (d.copies ?? []).some((c) => c.nbFilms > 1);
    case "noel": return d.noel === true;
    case "decouverte": return premier;
    case "annee": return d.year === e.v;
    case "recent": return premier && !!d.purchased && Date.parse(date) - Date.parse(d.purchased) <= JOURS_ARRIVAGE * JOUR;
    case "oublie": return premier && !!d.purchased && Date.parse(date) - Date.parse(d.purchased) >= PTS_OUBLIE_JOURS * JOUR;
  }
};

export interface Options { base: number; premier: boolean; date: string; bonusFrais: number; bonusOublie: number }

/** Points d'un visionnement un jour donné : la valeur de base, les bonus du film, puis les spéciaux en vigueur. */
export function appliquer(d: Disc, o: Options, speciaux: Special[]): { points: number; raisons: string[] } {
  let base = o.base, plus = o.bonusFrais + o.bonusOublie, mult = 1;
  const raisons: string[] = [];
  for (const s of speciaux) {
    let touche = false;
    for (const e of s.effets) {
      if (e.t === "film" && e.filmId === d.filmId) { if (e.fixe !== undefined) base = e.fixe; else { base *= e.x ?? 1; plus += e.plus ?? 0; } touche = true; }
      else if (e.t === "revoyure" && !o.premier) { base *= e.x; touche = true; }
      else if (e.t === "filtre" && correspond(e, d, o.date, o.premier)) { plus += e.plus; touche = true; }
      else if (e.t === "frais" && o.bonusFrais > 0) { plus += o.bonusFrais * (e.x - 1); touche = true; }
      else if (e.t === "anniv" && d.sortie && d.sortie.slice(5, 10) === e.jour && e.an - Number(d.sortie.slice(0, 4)) >= 5) { plus += (e.an - Number(d.sortie.slice(0, 4))) % 5 === 0 ? e.jalon : e.plus; touche = true; }
      else if (e.t === "pays" && dePays(d, e.zone)) { base *= e.x; touche = true; }
      else if (e.t === "mult") { mult *= e.x; touche = true; }
    }
    if (touche) raisons.push(s.court);
  }
  return { points: Math.round((base + plus) * Math.min(mult, 3)), raisons };
}

/** Bonus de la journée si tu as regardé assez de films. */
export function bonusSeuil(speciaux: Special[], nbFilms: number): { points: number; titre: string } | null {
  for (const s of speciaux) for (const e of s.effets) if (e.t === "seuil" && nbFilms >= e.films) return { points: e.bonus, titre: s.titre };
  return null;
}

/** Bonus de série : le dernier jour de la promo, si tu as regardé un film sur disque chaque jour. `jours` : les dates où tu as regardé quelque chose. */
export function bonusSerie(speciaux: Special[], date: string, jours: Set<string>): { points: number; titre: string } | null {
  for (const s of speciaux) for (const e of s.effets) {
    if (e.t !== "serie" || s.fin !== date) continue;
    const n = jourNum(s.fin) - jourNum(s.debut) + 1;
    if (n === e.jours && Array.from({ length: n }, (_, i) => dateDe(jourNum(s.debut) + i)).every((x) => jours.has(x))) return { points: e.bonus, titre: s.titre };
  }
  return null;
}

/** Points d'un film vu au cinéma un jour donné : PTS_CINEMA, relevé par un spécial « cinéma », multiplié par un spécial qui touche tout. */
export function appliquerSalle(speciaux: Special[]): { points: number; raisons: string[] } {
  let base = PTS_CINEMA, mult = 1;
  const raisons: string[] = [];
  for (const s of speciaux) {
    let touche = false;
    for (const e of s.effets) {
      if (e.t === "cinema") { base = Math.max(base, e.pts); touche = true; }
      else if (e.t === "mult") { mult *= e.x; touche = true; }
    }
    if (touche) raisons.push(s.court);
  }
  return { points: Math.round(base * Math.min(mult, 3)), raisons };
}

export const cinemaDe = (speciaux: Special[]) => speciaux.find((s) => s.effets.some((e) => e.t === "cinema"));

export const aGrace = (speciaux: Special[]) => speciaux.some((s) => s.effets.some((e) => e.t === "grace"));

/** Le gros chiffre de la bannière : « +3 pts », « ×2 », « 20 pts »… */
export function accroche(s: Special): string {
  const e = s.effets, m = e.find((x) => x.t === "mult");
  if (m && m.t === "mult") return `×${fr(m.x)} points`;
  const pa = e.find((x) => x.t === "pays");
  if (pa && pa.t === "pays") return `×${fr(pa.x)} points`;
  const an = e.find((x) => x.t === "anniv");
  if (an && an.t === "anniv") return `+${an.plus} pts`;
  const se = e.find((x) => x.t === "serie");
  if (se && se.t === "serie") return `+${se.bonus} pts`;
  const sg = e.find((x) => x.t === "seuil");
  if (sg && sg.t === "seuil") return `+${sg.bonus} pts · ${sg.films} films`;
  const f = e.find((x) => x.t === "film");
  if (f && f.t === "film") return f.fixe !== undefined ? `${f.fixe} pts` : f.x ? `×${fr(f.x)} points` : `+${f.plus ?? 0} pts`;
  const r = e.find((x) => x.t === "revoyure");
  if (r && r.t === "revoyure") return `Revoyure ×${fr(r.x)}`;
  const fr2 = e.find((x) => x.t === "frais");
  if (fr2 && fr2.t === "frais") return `Disque neuf ×${fr(fr2.x)}`;
  const ci = e.find((x) => x.t === "cinema");
  if (ci && ci.t === "cinema") return `${ci.pts} pts`;
  if (e.some((x) => x.t === "grace")) return "Zéro perte";
  const plus = Math.max(0, ...e.map((x) => (x.t === "filtre" ? x.plus : 0)));
  return `${e.filter((x) => x.t === "filtre").length > 1 ? "Jusqu'à " : ""}+${plus} pts`;
}

/** Pourquoi ces films : le critère de la promo, en une phrase. `n` : le nombre de films montrés. */
export function pourquoi(s: Special, n: number): string {
  const films = `${n} film${n > 1 ? "s" : ""}`;
  const f = s.effets.find((e) => e.t === "filtre");
  if (f && f.t === "filtre") {
    const v = String(f.v ?? "");
    const crit: Record<Critere, string> = {
      genre: `les films de genre ${v.toLowerCase()}`, format: `ceux que tu as en ${v}`, decennie: `sortis entre ${v} et ${Number(v) + 9}`, realisateur: `réalisés par ${v}`,
      court: "de moins de 1 h 40", long: "de plus de 2 h 30", classique: "sortis avant 1980", coffret: "qui viennent d'un coffret ou d'une compilation",
      oublie: "disques achetés il y a plus de 6 mois et jamais regardés", decouverte: "que tu n'as encore jamais vus sur disque",
      annee: `sortis en ${v}`, noel: "qui se passent à Noël", recent: `disques achetés dans les ${JOURS_ARRIVAGE} derniers jours`,
    };
    return `${films} de ta collection : ${crit[f.c]}.`;
  }
  if (s.effets.some((e) => e.t === "anniv")) return `${films} de ta collection qui fêtent aujourd'hui l'anniversaire de leur sortie.`;
  const pa = s.effets.find((e) => e.t === "pays");
  if (pa && pa.t === "pays") return `${films} de ta collection : ${pa.zone === "quebec" ? "des films québécois" : "des films canadiens, québécois compris"}.`;
  if (s.effets.some((e) => e.t === "cinema")) return "Les films à l'affiche au Canada : les plus populaires sont ici, mais tout film vu en salle compte.";
  if (s.effets.some((e) => e.t === "mult")) return `Toute ta collection est touchée, pas seulement ces films. Voici ${n > 1 ? `les ${n}` : "celui"} qui rapporte${n > 1 ? "nt" : ""} le plus.`;
  if (s.effets.some((e) => e.t === "seuil")) return `${films} choisis dans ta pile : regarde-les ce soir pour décrocher le bonus.`;
  if (s.effets.some((e) => e.t === "revoyure")) return `${films} que tu as déjà vus, à revoir.`;
  if (s.effets.some((e) => e.t === "frais")) return `${films} tout neufs dans ta pile.`;
  if (s.effets.some((e) => e.t === "grace")) return "Les films vus ailleurs que sur disque ne te coûtent aucun point.";
  if (s.effets.some((e) => e.t === "serie")) return "Un film sur disque chaque jour : si tu en manques un, la série est brisée.";
  return `${films} de ta collection.`;
}
