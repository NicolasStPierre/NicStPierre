import type { TmdbHit } from "./tmdb-types";

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

export type Confiance = "sure" | "maybe" | "none";

/** Compare un titre et une année à des résultats TMDB. « sure » = même titre et même année ; « maybe » = titre ou année proche. */
export function choisirMeilleur(titre: string, annee: number | null, hits: TmdbHit[]): { hit: TmdbHit | null; confiance: Confiance } {
  const t = norm(titre);
  let best: { hit: TmdbHit; score: number; titreOk: boolean; anneeOk: boolean } | null = null;
  for (const h of hits) {
    const titreOk = norm(h.title) === t || norm(h.originalTitle) === t;
    const dy = annee && h.year ? Math.abs(annee - h.year) : null;
    const anneeOk = dy === 0;
    const score = (titreOk ? 4 : 0) + (dy === 0 ? 3 : dy === 1 ? 1.5 : 0) + (norm(h.title).startsWith(t) || norm(h.originalTitle).startsWith(t) ? 1 : 0);
    if (!best || score > best.score) best = { hit: h, score, titreOk, anneeOk };
  }
  if (!best) return { hit: null, confiance: "none" };
  if (best.titreOk && (best.anneeOk || !annee)) return { hit: best.hit, confiance: "sure" };
  if (best.score >= 1.5) return { hit: best.hit, confiance: "maybe" };
  return { hit: best.hit, confiance: "none" };
}

/** Titres Dead Media : « Life of Pi [L'histoire de Pi] », « Warner Bros. Dune 2-Film Collection », « 9 / Coraline »... */
export function nettoyerTitreDeadMedia(brut: string): string {
  let t = brut.replace(/\[[^\]]*\]/g, " ").replace(/\([^)]*\)/g, " ");
  t = t.replace(/^warner bros\.?\s+/i, "").replace(/\b\d+-(movie|film)\s+collection\b/gi, " ").replace(/\b(collection|trilogy|double feature)\b/gi, " ");
  t = t.replace(/\s+/g, " ").trim();
  return t || brut.trim();
}
