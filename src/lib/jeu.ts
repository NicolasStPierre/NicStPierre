import type { Disc } from "./types";

/** Gamification : pousser à regarder ses films sur disque plutôt qu'en streaming.
 *  Tout est déduit des données existantes : un film « vu sur disque » est un film de la collection
 *  dont le dernier visionnement Letterboxd date d'après l'achat du disque. Rien à saisir à la main. */

export const OBJECTIF_SEMAINE = 3;

const JOUR = 864e5;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Lundi (AAAA-MM-JJ) de la semaine qui contient la date. */
export function lundi(date: string): string {
  const t = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
  const jour = (new Date(t).getUTCDay() + 6) % 7; // lundi = 0
  return iso(t - jour * JOUR);
}

/** Films de la collection regardés depuis l'achat du disque (séries exclues). */
export const vusSurDisque = (films: Disc[]) => films.filter((d) => !d.serieId && d.watched && (!d.purchased || d.watched >= d.purchased));

export interface Niveau { n: number; nom: string; min: number; suivant: number | null }
const NIVEAUX = [
  { nom: "Spectateur du dimanche", min: 0 },
  { nom: "Habitué du salon", min: 5 },
  { nom: "Rat de vidéoclub", min: 15 },
  { nom: "Projectionniste", min: 30 },
  { nom: "Gardien de la cinémathèque", min: 60 },
  { nom: "Gaston en personne", min: 100 },
];

export function niveau(nbVus: number): Niveau {
  let n = 0;
  NIVEAUX.forEach((x, i) => { if (nbVus >= x.min) n = i; });
  return { n: n + 1, nom: NIVEAUX[n].nom, min: NIVEAUX[n].min, suivant: NIVEAUX[n + 1]?.min ?? null };
}

export interface Badge { id: string; nom: string; desc: string; obtenu: boolean; progres: string }

export interface Jeu {
  vus: number; // films vus sur disque, depuis toujours
  total: number; // films de la collection
  semaine: number; // films vus sur disque cette semaine
  objectif: number;
  serie: number; // semaines d'affilée avec au moins un film sur disque (la semaine en cours compte dès qu'un film est vu)
  meilleureSerie: number;
  niveau: Niveau;
  badges: Badge[];
  aVoir: Disc | null; // le disque qui attend depuis le plus longtemps sur l'étagère
  attenteJours: number | null;
}

export function jeu(films: Disc[], now = new Date()): Jeu {
  const tuiles = films.filter((d) => !d.serieId);
  const vus = vusSurDisque(tuiles);
  const auj = iso(now.getTime());
  const cette = lundi(auj);

  const parSemaine = new Map<string, number>();
  for (const d of vus) { const s = lundi(d.watched!); parSemaine.set(s, (parSemaine.get(s) ?? 0) + 1); }

  // Série en cours : on remonte semaine par semaine. Une semaine en cours encore vide ne casse pas la série (il reste des jours).
  let serie = 0;
  for (let t = Date.parse(`${cette}T00:00:00Z`) - (parSemaine.has(cette) ? 0 : 7 * JOUR); parSemaine.has(iso(t)); t -= 7 * JOUR) serie++;
  let meilleureSerie = 0, courante = 0, precedente = 0;
  for (const s of [...parSemaine.keys()].sort()) {
    const t = Date.parse(`${s}T00:00:00Z`);
    courante = precedente && t - precedente === 7 * JOUR ? courante + 1 : 1;
    precedente = t;
    meilleureSerie = Math.max(meilleureSerie, courante);
  }

  const semaine = parSemaine.get(cette) ?? 0;
  const nbVus = vus.length;
  const frais = vus.some((d) => d.purchased && Date.parse(d.watched!) - Date.parse(d.purchased) <= 7 * JOUR);
  const oublie = vus.some((d) => d.purchased && Date.parse(d.watched!) - Date.parse(d.purchased) >= 365 * JOUR);
  const formats = new Set(vus.flatMap((d) => (d.copies ?? [d]).map((c) => c.format)));
  const deuxFilmsJour = [...vus.reduce((m, d) => m.set(d.watched!, (m.get(d.watched!) ?? 0) + 1), new Map<string, number>()).values()].some((n) => n >= 2);
  const reste = tuiles.filter((d) => !d.seen);

  const b = (id: string, nom: string, desc: string, obtenu: boolean, progres = ""): Badge => ({ id, nom, desc, obtenu, progres });
  const badges: Badge[] = [
    b("premier", "Premier disque", "Regarder un film de ta collection.", nbVus >= 1, `${Math.min(nbVus, 1)} / 1`),
    b("dix", "Dix sur l'étagère", "Regarder 10 films de ta collection.", nbVus >= 10, `${Math.min(nbVus, 10)} / 10`),
    b("cinquante", "Demi-centaine", "Regarder 50 films de ta collection.", nbVus >= 50, `${Math.min(nbVus, 50)} / 50`),
    b("frais", "Sorti de l'emballage", "Regarder un disque dans la semaine qui suit son achat.", frais),
    b("oublie", "Retour de l'oublié", "Regarder un disque qui attendait depuis plus d'un an.", oublie),
    b("trio", "Semaine complète", `Regarder ${OBJECTIF_SEMAINE} films sur disque dans la même semaine.`, [...parSemaine.values()].some((n) => n >= OBJECTIF_SEMAINE), `${Math.min(Math.max(...parSemaine.values(), 0), OBJECTIF_SEMAINE)} / ${OBJECTIF_SEMAINE}`),
    b("serie4", "Un mois sans streaming", "4 semaines d'affilée avec au moins un film sur disque.", meilleureSerie >= 4, `${Math.min(meilleureSerie, 4)} / 4`),
    b("double", "Double programme", "Deux films le même jour.", deuxFilmsJour),
    b("formats", "Collectionneur de formats", "Regarder un film en 4K UHD, un en Blu-ray et un en DVD.", ["4K UHD", "Blu-ray", "DVD"].every((f) => formats.has(f as Disc["format"])), `${["4K UHD", "Blu-ray", "DVD"].filter((f) => formats.has(f as Disc["format"])).length} / 3`),
    b("vide", "Étagère épuisée", "Avoir vu tous les films de la collection.", tuiles.length > 0 && reste.length === 0),
  ];

  const aVoir = [...reste].filter((d) => d.purchased).sort((a, c) => a.purchased.localeCompare(c.purchased))[0] ?? reste[0] ?? null;
  return {
    vus: nbVus, total: tuiles.length, semaine, objectif: OBJECTIF_SEMAINE, serie, meilleureSerie, niveau: niveau(nbVus), badges, aVoir,
    attenteJours: aVoir?.purchased ? Math.max(0, Math.floor((now.getTime() - Date.parse(aVoir.purchased)) / JOUR)) : null,
  };
}
