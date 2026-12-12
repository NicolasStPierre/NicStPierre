"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import { parsePrix } from "./format";
import { movieDetails } from "./tmdb";
import type { Format } from "./types";

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/connexion");
}

interface AddDiscInput { tmdbId: number; format: Format; barcode?: string | null; prix: string; date: string }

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
      { tmdb_id: f.tmdbId, title: f.title, original_title: f.originalTitle, year: f.year, runtime: f.runtime, director: f.director, genres: f.genres, overview: f.overview, poster_path: f.posterPath, backdrop_path: f.backdropPath },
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
  revalidatePath("/", "layout");
  return { id: disc.id };
}

/** Ajoute un film à la wishlist depuis une recherche TMDB. */
export async function addWishFromTmdb(tmdbId: number): Promise<{ filmId?: string; error?: string }> {
  const sb = await supabaseServer();
  const film = await upsertFilm(sb, tmdbId);
  if (!film.id) return { error: film.error };
  const { error } = await sb.from("wishlist").upsert({ film_id: film.id }, { onConflict: "user_id,film_id", ignoreDuplicates: true });
  if (error) return { error: error.message };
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
  revalidatePath("/", "layout");
  return {};
}
