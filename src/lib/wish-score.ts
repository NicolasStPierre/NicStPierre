import type { SupabaseClient } from "@supabase/supabase-js";
import { scoreGouts, scoreRejouabilite, type NoteFilm, type VueFilm } from "./taste";

type Sb = SupabaseClient;

interface FilmL { id: string; title: string; original_title: string | null; year: number | null; runtime: number | null; director: string | null; genres: string[] | null; overview: string | null }
interface WishL { id: string; film_id: string; films: FilmL | null }
interface EntryL { film_id: string; rating: number | string | null; watched_on: string | null; rewatch: boolean | null; films: { genres: string[] | null; director: string | null } | null }

export function verdictCle(opinion: number | null, indice: number): "see" | "go" | "maybe" | "wait" {
  if (opinion === null) return "see";
  return indice >= 8 ? "go" : indice >= 6.5 ? "maybe" : "wait";
}

const LIBELLE = { see: "À voir d'abord", go: "Oui, fonce", maybe: "Plutôt oui", wait: "Pas pressé" } as const;

/** Recalcule et enregistre goûts, avis, rejouabilité, indice d'achat et verdict (formules, sans IA). */
export async function recalculerWishlist(sb: Sb, userId: string, opts: { filmId?: string } = {}): Promise<{ maj: number }> {
  let q = sb.from("wishlist").select("id, film_id, films(id, title, original_title, year, runtime, director, genres, overview)").eq("user_id", userId);
  if (opts.filmId) q = q.eq("film_id", opts.filmId);
  const { data: wl, error } = await q;
  if (error) throw new Error(`wishlist: ${error.message}`);
  const wishes = (wl ?? []) as unknown as WishL[];
  if (!wishes.length) return { maj: 0 };

  const { data: en, error: e2 } = await sb.from("letterboxd_entries").select("film_id, rating, watched_on, rewatch, films(genres, director)").eq("user_id", userId);
  if (e2) throw new Error(`entrées: ${e2.message}`);
  const toutes = ((en ?? []) as unknown as EntryL[]).sort((a, b) => (b.watched_on ?? "").localeCompare(a.watched_on ?? ""));
  const derniere = new Map<string, EntryL>(); // dernière entrée notée de chaque film
  const parFilm = new Map<string, EntryL[]>();
  for (const x of toutes) {
    parFilm.set(x.film_id, [...(parFilm.get(x.film_id) ?? []), x]);
    if (x.rating !== null && !derniere.has(x.film_id)) derniere.set(x.film_id, x);
  }
  const notes: NoteFilm[] = [...derniere.values()].map((x) => ({ filmId: x.film_id, rating: Number(x.rating), genres: x.films?.genres ?? [], director: x.films?.director ?? "" }));
  const vus: VueFilm[] = [...parFilm.entries()].map(([filmId, l]) => ({
    filmId, genres: l[0].films?.genres ?? [], director: l[0].films?.director ?? "",
    vues: Math.max(l.length, 1 + l.filter((e) => e.rewatch).length),
    rating: derniere.has(filmId) ? Number(derniere.get(filmId)!.rating) : null,
  }));

  let maj = 0;
  for (const w of wishes) {
    const f = w.films;
    if (!f) continue;
    const g = scoreGouts({ filmId: f.id, genres: f.genres ?? [], director: f.director ?? "" }, notes);
    const vu = derniere.get(w.film_id);
    const opinion = vu ? Number(vu.rating) * 2 : null;
    const r = scoreRejouabilite({ filmId: f.id, genres: f.genres ?? [], director: f.director ?? "" }, vus);
    const replay = r?.score ?? null;
    const replayNote = r?.note ?? null;
    const crit = [g?.score ?? null, opinion, replay].filter((x): x is number => x !== null);
    const indice = crit.length ? Math.round((crit.reduce((a, x) => a + x, 0) / crit.length) * 10) / 10 : null;
    const { error: e3 } = await sb.from("wishlist").update({
      taste_score: g?.score ?? null, taste_note: g?.note ?? null, opinion_score: opinion,
      replay_score: replay, replay_note: replayNote, purchase_index: indice, verdict: indice === null ? null : LIBELLE[verdictCle(opinion, indice)],
    }).eq("id", w.id);
    if (e3) throw new Error(`mise à jour: ${e3.message}`);
    maj++;
  }
  return { maj };
}
