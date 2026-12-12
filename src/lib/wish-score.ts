import type { SupabaseClient } from "@supabase/supabase-js";
import { estimerRejouabilite, type FilmPourReplay, type Rejouabilite } from "./replay";
import { scoreGouts, type NoteFilm } from "./taste";

type Sb = SupabaseClient;
export type Estimateur = (f: FilmPourReplay) => Promise<Rejouabilite | null>;

interface FilmL { id: string; title: string; original_title: string | null; year: number | null; runtime: number | null; director: string | null; genres: string[] | null; overview: string | null }
interface WishL { id: string; film_id: string; replay_score: number | string | null; replay_note: string | null; films: FilmL | null }
interface EntryL { film_id: string; rating: number | string | null; watched_on: string | null; films: { genres: string[] | null; director: string | null } | null }

export function verdictCle(opinion: number | null, indice: number): "see" | "go" | "maybe" | "wait" {
  if (opinion === null) return "see";
  return indice >= 8 ? "go" : indice >= 6.5 ? "maybe" : "wait";
}

/** Recalcule et enregistre goûts, avis, rejouabilité (Claude, une seule fois par film), indice d'achat et verdict. */
export async function recalculerWishlist(sb: Sb, userId: string, opts: { filmId?: string; estimateur?: Estimateur; maxEstimations?: number } = {}): Promise<{ maj: number; estimes: number }> {
  let q = sb.from("wishlist").select("id, film_id, replay_score, replay_note, films(id, title, original_title, year, runtime, director, genres, overview)").eq("user_id", userId);
  if (opts.filmId) q = q.eq("film_id", opts.filmId);
  const { data: wl, error } = await q;
  if (error) throw new Error(`wishlist: ${error.message}`);
  const wishes = (wl ?? []) as unknown as WishL[];
  if (!wishes.length) return { maj: 0, estimes: 0 };

  const { data: en, error: e2 } = await sb.from("letterboxd_entries").select("film_id, rating, watched_on, films(genres, director)").eq("user_id", userId).not("rating", "is", null);
  if (e2) throw new Error(`entrées: ${e2.message}`);
  const entries = ((en ?? []) as unknown as EntryL[]).filter((x) => x.rating !== null)
    .sort((a, b) => (b.watched_on ?? "").localeCompare(a.watched_on ?? ""));
  const derniere = new Map<string, EntryL>();
  for (const x of entries) if (!derniere.has(x.film_id)) derniere.set(x.film_id, x);
  const notes: NoteFilm[] = [...derniere.values()].map((x) => ({ filmId: x.film_id, rating: Number(x.rating), genres: x.films?.genres ?? [], director: x.films?.director ?? "" }));

  const estimer = opts.estimateur ?? estimerRejouabilite;
  let reste = opts.maxEstimations ?? 5, maj = 0, estimes = 0;
  for (const w of wishes) {
    const f = w.films;
    if (!f) continue;
    const g = scoreGouts({ filmId: f.id, genres: f.genres ?? [], director: f.director ?? "" }, notes);
    const vu = derniere.get(w.film_id);
    const opinion = vu ? Number(vu.rating) * 2 : null;
    let replay = w.replay_score === null ? null : Number(w.replay_score);
    let replayNote = w.replay_note;
    if (replay === null && reste > 0) {
      reste--;
      const r = await estimer({ title: f.title, originalTitle: f.original_title, year: f.year ?? 0, director: f.director ?? "", genres: f.genres ?? [], overview: f.overview ?? "", runtime: f.runtime ?? 0 });
      if (r) { replay = r.score; replayNote = r.note; estimes++; }
    }
    const crit = [g?.score ?? null, opinion, replay].filter((x): x is number => x !== null);
    const indice = crit.length ? Math.round((crit.reduce((a, x) => a + x, 0) / crit.length) * 10) / 10 : null;
    const { error: e3 } = await sb.from("wishlist").update({
      taste_score: g?.score ?? null, taste_note: g?.note ?? null, opinion_score: opinion,
      replay_score: replay, replay_note: replayNote, purchase_index: indice, verdict: indice === null ? null : verdictCle(opinion, indice),
    }).eq("id", w.id);
    if (e3) throw new Error(`mise à jour: ${e3.message}`);
    maj++;
  }
  return { maj, estimes };
}
