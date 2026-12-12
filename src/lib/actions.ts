"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import { parsePrix } from "./format";
import type { Format } from "./types";

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/connexion");
}

interface AddDiscInput { tmdbId: number; title: string; year: number; runtime: number; format: Format; barcode?: string | null; prix: string; date: string }

export async function addDisc(i: AddDiscInput): Promise<{ id?: string; error?: string }> {
  const sb = await supabaseServer();
  const { data: film, error: e1 } = await sb
    .from("films")
    .upsert({ tmdb_id: i.tmdbId, title: i.title, year: i.year, runtime: i.runtime }, { onConflict: "user_id,tmdb_id" })
    .select("id")
    .single();
  if (e1) return { error: e1.message };
  const { data: disc, error: e2 } = await sb
    .from("discs")
    .insert({ film_id: film.id, format: i.format, barcode: i.barcode ?? null, price: parsePrix(i.prix), purchased_on: /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : undefined })
    .select("id")
    .single();
  if (e2) return { error: e2.message };
  revalidatePath("/", "layout");
  return { id: disc.id };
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
