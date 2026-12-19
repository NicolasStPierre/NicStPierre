"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import { parsePrix } from "./format";
import { importerDeadMedia, importExportBatch, origine, proposerDeadMedia, syncRss, type DisqueAImporter, type Proposition, type ResumeDead, type ResumeExport, type SyncResume } from "./import-core";
import type { DeadRow } from "./deadmedia";
import type { LbEntry } from "./letterboxd";
import { movieDetails, tvDetails } from "./tmdb";
import { recalculerWishlist } from "./wish-score";
import { jourLocal } from "./jeu";
import type { Format } from "./types";

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  (await cookies()).delete("gc_profil");
  redirect("/connexion");
}

/** Profil invité : on voit la collection, sans prix, sans notes, sans wishlist ni stats. */
export async function entrerInvite() {
  (await cookies()).set("gc_profil", "invite", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect("/");
}

/** Quitte le profil invité (retour au profil de Nicolas, avec connexion si besoin). */
export async function quitterInvite() {
  (await cookies()).delete("gc_profil");
  redirect("/connexion");
}

interface AddDiscInput { tmdbId: number; format: Format; barcode?: string | null; prix: string; date: string; extras?: number[] }

/** Crée (ou met à jour) la ligne film avec les détails TMDB : synopsis, réalisateur, genres, affiche, image de fond. */
async function upsertFilm(sb: Awaited<ReturnType<typeof supabaseServer>>, tmdbId: number): Promise<{ id?: string; error?: string }> {
  let f;
  try {
    f = await movieDetails(tmdbId);
  } catch {
    return { error: "TMDB ne répond pas." };
  }
  const { data, error } = await sb
    .from("films")
    .upsert(
      { tmdb_id: f.tmdbId, title: f.title, original_title: f.originalTitle, year: f.year, runtime: f.runtime, director: f.director, genres: f.genres, overview: f.overview, poster_path: f.posterPath, backdrop_path: f.backdropPath, logo_path: f.logoPath, ...origine(f) },
      { onConflict: "user_id,tmdb_id" },
    )
    .select("id")
    .single();
  return error ? { error: error.message } : { id: data.id };
}

export async function addDisc(i: AddDiscInput): Promise<{ id?: string; error?: string }> {
  const sb = await supabaseServer();
  const film = await upsertFilm(sb, i.tmdbId);
  if (!film.id) return { error: film.error };
  const { data: disc, error } = await sb
    .from("discs")
    .insert({ film_id: film.id, format: i.format, barcode: i.barcode ?? null, price: parsePrix(i.prix), purchased_on: /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : undefined })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? "Ce code-barres est déjà dans ta collection." : "Impossible d'ajouter ce disque. Réessaie." };
  // Compilation : les autres films du disque, dans l'ordre choisi.
  let pos = 2;
  for (const tmdbId of (i.extras ?? []).filter((n) => Number.isInteger(n) && n !== i.tmdbId).slice(0, 40)) {
    const f = await upsertFilm(sb, tmdbId);
    if (f.id && f.id !== film.id) await sb.from("disc_films").upsert({ disc_id: disc.id, film_id: f.id, position: pos++ }, { onConflict: "disc_id,film_id", ignoreDuplicates: true });
  }
  revalidatePath("/", "layout");
  return { id: disc.id };
}

/** Compilation : ajoute un autre film contenu dans le même disque (ex. une collection intégrale). */
export async function ajouterFilmAuDisque(discId: string, tmdbId: number): Promise<{ filmId?: string; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(discId)) return { error: "Disque invalide." };
  const sb = await supabaseServer();
  const { data: disc } = await sb.from("discs").select("id, film_id").eq("id", discId).maybeSingle();
  if (!disc) return { error: "Disque introuvable." };
  const film = await upsertFilm(sb, tmdbId);
  if (!film.id) return { error: film.error };
  if (film.id === disc.film_id) return { error: "C'est déjà le film principal de ce disque." };
  const { data: derniers } = await sb.from("disc_films").select("position").eq("disc_id", discId).order("position", { ascending: false }).limit(1);
  const { error } = await sb.from("disc_films").upsert({ disc_id: discId, film_id: film.id, position: (derniers?.[0]?.position ?? 1) + 1 }, { onConflict: "disc_id,film_id", ignoreDuplicates: true });
  if (error) return { error: "Impossible d'ajouter ce film au disque." };
  revalidatePath("/", "layout");
  return { filmId: film.id };
}

export async function retirerFilmDuDisque(discId: string, filmId: string): Promise<{ error?: string }> {
  const sb = await supabaseServer();
  const { error } = await sb.from("disc_films").delete().eq("disc_id", discId).eq("film_id", filmId);
  if (error) return { error: "Impossible de retirer ce film." };
  revalidatePath("/", "layout");
  return {};
}

/** Ajoute un coffret de série avec les saisons qu'il contient. */
export async function addSerie(i: { tmdbId: number; format: Format; prix: string; date: string; discs: number; saisons: number[]; barcode?: string | null }): Promise<{ id?: string; error?: string }> {
  const sb = await supabaseServer();
  let t;
  try { t = await tvDetails(i.tmdbId); } catch { return { error: "TMDB ne répond pas." }; }
  const connues = new Set(t.seasons.map((s) => s.n));
  const owned = [...new Set(i.saisons)].filter((n) => connues.has(n)).sort((a, b) => a - b);
  if (!owned.length) return { error: "Choisis au moins une saison." };
  const { data, error } = await sb.from("series").insert({
    tmdb_id: t.tmdbId, title: t.title, creator: t.creator, first_year: t.firstYear, last_year: t.lastYear, overview: t.overview, genres: t.genres,
    poster_path: t.posterPath, backdrop_path: t.backdropPath, logo_path: t.logoPath, seasons: t.seasons, owned_seasons: owned, seen_seasons: [],
    format: i.format, discs_count: Math.min(60, Math.max(1, Math.round(i.discs) || 1)), price: parsePrix(i.prix), barcode: i.barcode ?? null,
    purchased_on: /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : undefined,
  }).select("id").single();
  if (error) return { error: "Impossible d'ajouter cette série. Réessaie." };
  revalidatePath("/", "layout");
  return { id: data.id };
}

/** Coche ou décoche une saison vue (Letterboxd ne suit pas les séries). */
export async function basculerSaisonVue(serieId: string, saison: number): Promise<{ seen?: number[]; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(serieId) || !Number.isInteger(saison)) return { error: "Saison invalide." };
  const sb = await supabaseServer();
  const { data } = await sb.from("series").select("seen_seasons, seen_dates").eq("id", serieId).maybeSingle();
  if (!data) return { error: "Série introuvable." };
  const cur: number[] = data.seen_seasons ?? [];
  const dates: Record<string, string> = { ...(data.seen_dates ?? {}) };
  const vue = cur.includes(saison);
  const seen = vue ? cur.filter((n) => n !== saison) : [...cur, saison].sort((a, b) => a - b);
  if (vue) delete dates[String(saison)]; else dates[String(saison)] = jourLocal(new Date()); // c'est ce jour-là que les points tombent
  const { error } = await sb.from("series").update({ seen_seasons: seen, seen_dates: dates }).eq("id", serieId);
  if (error) return { error: "Impossible d'enregistrer." };
  revalidatePath("/", "layout");
  return { seen };
}

/** Coffret : nom affiché, et si le « film principal » du disque n'est que le coffret lui-même (pas un film à part). */
export async function reglerCoffret(discId: string, boxTitle: string, mainIsBox: boolean): Promise<{ error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(discId)) return { error: "Disque invalide." };
  const sb = await supabaseServer();
  const { error } = await sb.from("discs").update({ box_title: boxTitle.trim().slice(0, 120) || null, main_is_box: mainIsBox }).eq("id", discId);
  if (error) return { error: "Impossible d'enregistrer le coffret." };
  revalidatePath("/", "layout");
  return {};
}

/** Ajoute un film à la wishlist depuis une recherche TMDB. */
export async function addWishFromTmdb(tmdbId: number): Promise<{ filmId?: string; error?: string }> {
  const sb = await supabaseServer();
  const film = await upsertFilm(sb, tmdbId);
  if (!film.id) return { error: film.error };
  const { error } = await sb.from("wishlist").upsert({ film_id: film.id }, { onConflict: "user_id,film_id", ignoreDuplicates: true });
  if (error) return { error: error.message };
  await recalculer(film.id);
  revalidatePath("/", "layout");
  return { filmId: film.id };
}

/** Le ratio d'image du disque est modifiable à la main. */
export async function setRatio(discId: string, ratio: string): Promise<{ error?: string }> {
  const sb = await supabaseServer();
  const { error } = await sb.from("discs").update({ aspect_ratio: ratio.trim().slice(0, 60) || null }).eq("id", discId);
  if (error) return { error: error.message };
  revalidatePath(`/disque/${discId}`);
  return {};
}

export async function toggleWish(filmId: string, on: boolean): Promise<{ error?: string }> {
  const sb = await supabaseServer();
  const r = on
    ? await sb.from("wishlist").upsert({ film_id: filmId }, { onConflict: "user_id,film_id", ignoreDuplicates: true })
    : await sb.from("wishlist").delete().eq("film_id", filmId);
  if (r.error) return { error: r.error.message };
  if (on) await recalculer(filmId);
  revalidatePath("/", "layout");
  return {};
}

/** Recalcule l'indice d'achat ; un échec n'empêche jamais l'ajout. */
async function recalculer(filmId?: string) {
  try {
    const { data } = await (await supabaseServer()).auth.getUser();
    if (data.user) await recalculerWishlist(await supabaseServer(), data.user.id, { filmId });
  } catch { /* l'indice sera recalculé à la prochaine synchronisation */ }
}

async function utilisateur() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ? { sb, userId: data.user.id } : null;
}

export async function saveSettings(i: { rssUrl: string; gaston: number; netflix: number; resalePct: number; viewsFactor: number; playerPrice: number; playerMonths: number }): Promise<{ error?: string }> {
  const u = await utilisateur();
  if (!u) return { error: "Non connecté." };
  const rss = i.rssUrl.trim();
  if (rss && !/^https:\/\/letterboxd\.com\/[A-Za-z0-9_-]+\/rss\/?$/.test(rss)) return { error: "L'adresse du flux doit ressembler à https://letterboxd.com/ton-nom/rss/" };
  if (![i.gaston, i.netflix].every((n) => Number.isFinite(n) && n >= 0 && n < 1000)) return { error: "Les montants doivent être entre 0 et 999." };
  if (!(i.resalePct >= 0 && i.resalePct <= 100)) return { error: "La revente doit être entre 0 et 100 %." };
  if (!(i.viewsFactor >= 0.5 && i.viewsFactor <= 10)) return { error: "Le facteur de revoyures doit être entre 0,5 et 10." };
  if (!(i.playerPrice >= 0 && i.playerPrice < 10000)) return { error: "Le prix du lecteur est invalide." };
  if (!(Number.isInteger(i.playerMonths) && i.playerMonths >= 1 && i.playerMonths <= 600)) return { error: "La durée de vie du lecteur doit être entre 1 et 600 mois." };
  const { error } = await u.sb.from("settings").upsert({ user_id: u.userId, letterboxd_rss_url: rss || null, gaston_monthly: i.gaston, netflix_monthly: i.netflix,
    resale_pct: i.resalePct, views_factor: i.viewsFactor, player_price: i.playerPrice, player_months: i.playerMonths, updated_at: new Date().toISOString() });
  if (error) return { error: "Enregistrement impossible." };
  revalidatePath("/", "layout");
  return {};
}

export async function syncNow(): Promise<{ resume?: SyncResume; error?: string }> {
  const u = await utilisateur();
  if (!u) return { error: "Non connecté." };
  const { data } = await u.sb.from("settings").select("letterboxd_rss_url").maybeSingle();
  if (!data?.letterboxd_rss_url) return { error: "Aucun flux Letterboxd enregistré." };
  try {
    const resume = await syncRss(u.sb, u.userId, data.letterboxd_rss_url);
    await recalculer();
    revalidatePath("/", "layout");
    return { resume };
  } catch (e) {
    return { error: e instanceof Error && e.message.startsWith("Letterboxd") ? "Letterboxd ne répond pas. Réessaie plus tard." : "La synchronisation a échoué." };
  }
}

/** Synchronisation discrète à l'ouverture de l'app : ne recalcule et ne rafraîchit que s'il y a du nouveau. */
export async function syncAuto(): Promise<{ ajoutees: number }> {
  const u = await utilisateur();
  if (!u) return { ajoutees: 0 };
  const { data } = await u.sb.from("settings").select("letterboxd_rss_url").maybeSingle();
  if (!data?.letterboxd_rss_url) return { ajoutees: 0 };
  try {
    const r = await syncRss(u.sb, u.userId, data.letterboxd_rss_url);
    if (r.ajoutees > 0) { await recalculer(); revalidatePath("/", "layout"); }
    return { ajoutees: r.ajoutees };
  } catch {
    return { ajoutees: 0 };
  }
}

export async function importLetterboxdBatch(entries: LbEntry[]): Promise<ResumeExport & { error?: string }> {
  const vide = { ajoutees: 0, doublons: 0, introuvables: [] as string[] };
  const u = await utilisateur();
  if (!u) return { ...vide, error: "Non connecté." };
  const lot = entries.slice(0, 20).filter((e) => typeof e.title === "string" && e.title.length < 300);
  try {
    const r = await importExportBatch(u.sb, u.userId, lot);
    await recalculer();
    revalidatePath("/", "layout");
    return r;
  } catch {
    return { ...vide, introuvables: lot.map((e) => e.title), error: "Lot échoué." };
  }
}

export async function proposerDeadMediaAction(rows: DeadRow[]): Promise<Proposition[]> {
  const u = await utilisateur();
  if (!u) return [];
  return proposerDeadMedia(rows.slice(0, 10));
}

export async function commitDeadMedia(items: DisqueAImporter[]): Promise<ResumeDead> {
  const u = await utilisateur();
  if (!u) return { ajoutes: 0, doublons: 0, echecs: items.length };
  const lot = items.slice(0, 10).filter((i) => Number.isInteger(i.tmdbId) && (i.format === "4K UHD" || i.format === "Blu-ray"));
  const r = await importerDeadMedia(u.sb, u.userId, lot);
  revalidatePath("/", "layout");
  return r;
}

/** Bouton « Recalculer » : met à jour tous les indices d'achat. */
export async function recalculerTout(): Promise<{ maj?: number; error?: string }> {
  const u = await utilisateur();
  if (!u) return { error: "Non connecté." };
  try {
    const r = await recalculerWishlist(u.sb, u.userId);
    revalidatePath("/", "layout");
    return r;
  } catch { return { error: "Calcul impossible." }; }
}
