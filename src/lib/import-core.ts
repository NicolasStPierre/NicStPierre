import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { variantes } from "./barcode";
import { etoiles } from "./format";
import { parseRss, type LbEntry } from "./letterboxd";
import { choisirMeilleur, nettoyerTitreDeadMedia, type Confiance } from "./match";
import { movieDetails, searchMovies } from "./tmdb";
import type { TmdbHit } from "./tmdb-types";
import type { DeadRow } from "./deadmedia";
import type { Format } from "./types";

/** Les fonctions ci-dessous prennent un client Supabase : celui de l'utilisateur (RLS) ou le client service role (tâche planifiée). */
type Sb = SupabaseClient;

/** Colonnes d'origine d'un film (pays de production, québécois ou non, saga), pour les fêtes du Québec et du Canada et les marathons de saga. `origine_at` : quand on l'a vérifié. */
export const origine = (f: { countries?: string[]; quebec?: boolean; noel?: boolean; saga?: { id: number; nom: string } | null; sortie?: string | null }) => ({
  sortie_le: f.sortie ?? null, countries: f.countries ?? [], quebec: f.quebec ?? false, noel: f.noel ?? false, collection_id: f.saga?.id ?? null, collection_nom: f.saga?.nom ?? null, origine_at: new Date().toISOString(),
});

/** Remplit l'origine des films qui n'en ont pas encore (ajoutés avant cette fonction) : quelques-uns par passage, six à la fois, jusqu'à ce que tout soit fait.
 *  Réservé à la synchronisation de fond (cron) : jamais sur le chemin d'une page, ce serait des secondes d'attente. */
export async function completerOrigines(sb: Sb, userId: string, max = 36): Promise<number> {
  const { data } = await sb.from("films").select("id, tmdb_id").eq("user_id", userId).or("origine_at.is.null,noel.is.null").limit(max);
  const films = data ?? [];
  let n = 0;
  for (let i = 0; i < films.length; i += 6) {
    await Promise.all(films.slice(i, i + 6).map(async (f) => {
      try {
        const d = await movieDetails(f.tmdb_id);
        const { error } = await sb.from("films").update(origine(d)).eq("id", f.id);
        if (!error) n++;
      } catch { /* TMDB ne répond pas : on réessaie au prochain passage */ }
    }));
  }
  return n;
}

/** Retrouve la ligne film, ou la crée avec les détails TMDB (réalisateur, genres, synopsis, affiche). */
export async function ensureFilm(sb: Sb, userId: string, tmdbId: number): Promise<{ id: string; title: string; created: boolean } | null> {
  const { data: ex } = await sb.from("films").select("id, title").eq("user_id", userId).eq("tmdb_id", tmdbId).maybeSingle();
  if (ex) return { id: ex.id, title: ex.title, created: false };
  let f;
  try { f = await movieDetails(tmdbId); } catch { return null; }
  const { data, error } = await sb
    .from("films")
    .upsert(
      { user_id: userId, tmdb_id: f.tmdbId, title: f.title, original_title: f.originalTitle, year: f.year, runtime: f.runtime, director: f.director, genres: f.genres, overview: f.overview, poster_path: f.posterPath, backdrop_path: f.backdropPath, logo_path: f.logoPath, ...origine(f) },
      { onConflict: "user_id,tmdb_id" },
    )
    .select("id, title")
    .single();
  return error ? null : { id: data.id, title: data.title, created: true };
}

/** Ajoute une entrée Letterboxd. Renvoie false si elle existe déjà (pas de saisie en double). */
export async function addEntry(sb: Sb, userId: string, filmId: string, e: LbEntry): Promise<boolean> {
  if (!e.watchedOn) {
    // note ou « vu » sans date : seulement si le film n'a encore aucune entrée
    const { count } = await sb.from("letterboxd_entries").select("id", { count: "exact", head: true }).eq("film_id", filmId);
    if (count) return false;
  }
  const { error } = await sb.from("letterboxd_entries").insert({
    user_id: userId, film_id: filmId, rating: e.rating, watched_on: e.watchedOn, rewatch: e.rewatch,
    source: e.kind === "rss" ? "rss" : "export", letterboxd_guid: e.guid,
  });
  if (error) {
    if (error.code === "23505") return false;
    throw new Error(error.message);
  }
  return true;
}

export interface SyncResume { entrees: number; ajoutees: number; nouveauxFilms: number; restantes: number; publications: number }

/** Lit le flux RSS Letterboxd et ajoute ce qui manque. Limite le nombre de nouveaux films par passage (durée des fonctions). */
export async function syncRss(sb: Sb, userId: string, url: string, maxNouveauxFilms = 25): Promise<SyncResume> {
  const u = new URL(url);
  if (u.protocol !== "https:" || u.hostname !== "letterboxd.com") throw new Error("Adresse de flux invalide");
  const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; GastonClub)" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Letterboxd ${res.status}`);
  const entries = parseRss(await res.text());

  let ajoutees = 0, nouveaux = 0, restantes = 0;
  const neuves: { e: LbEntry; filmId: string; title: string }[] = [];
  for (const e of entries) { // du plus récent au plus ancien : le flux est déjà dans cet ordre
    if (!e.tmdbId) continue;
    const { data: ex } = await sb.from("films").select("id").eq("user_id", userId).eq("tmdb_id", e.tmdbId).maybeSingle();
    if (!ex && nouveaux >= maxNouveauxFilms) { restantes++; continue; }
    const film = await ensureFilm(sb, userId, e.tmdbId);
    if (!film) { restantes++; continue; }
    if (film.created) nouveaux++;
    if (await addEntry(sb, userId, film.id, e)) { ajoutees++; neuves.push({ e, filmId: film.id, title: film.title }); }
  }

  // Publications du feed pour les entrées vraiment nouvelles (les 10 plus récentes)
  const recentes = neuves.slice(0, 10);
  let publications = 0;
  if (recentes.length) {
    const ids = recentes.map((n) => n.filmId);
    const [{ data: discs }, { data: dans }] = await Promise.all([sb.from("discs").select("film_id").in("film_id", ids), sb.from("disc_films").select("film_id").in("film_id", ids)]);
    const possedes = new Set([...(discs ?? []), ...(dans ?? [])].map((d) => d.film_id));
    const annee = new Date().getFullYear();
    const rows = recentes.map(({ e, filmId, title }) => ({
      user_id: userId, character: "Letterboxd", film_id: filmId, created_at: e.publishedAt ?? new Date().toISOString(),
      body: `Tu as vu ${title}${e.rating ? `, ${etoiles(e.rating)}` : ""}.${possedes.has(filmId) && e.watchedOn?.startsWith(String(annee)) ? " Il sort de tes suggestions cette année." : ""}`,
    }));
    const { error } = await sb.from("feed_posts").insert(rows);
    if (!error) publications = rows.length;
  }
  return { entrees: entries.length, ajoutees, nouveauxFilms: nouveaux, restantes, publications };
}

export interface ResumeExport { ajoutees: number; doublons: number; introuvables: string[] }

/** Lot d'entrées issues des fichiers d'export : rapprochement TMDB par titre et année, puis ajout. */
export async function importExportBatch(sb: Sb, userId: string, entries: LbEntry[]): Promise<ResumeExport> {
  const out: ResumeExport = { ajoutees: 0, doublons: 0, introuvables: [] };
  for (const e of entries) {
    let hits: TmdbHit[] = [];
    try { hits = await searchMovies(e.title, e.year); if (!hits.length && e.year) hits = await searchMovies(e.title); } catch { /* introuvable */ }
    const { hit, confiance } = choisirMeilleur(e.title, e.year, hits);
    if (!hit || confiance === "none") { out.introuvables.push(`${e.title}${e.year ? ` (${e.year})` : ""}`); continue; }
    const film = await ensureFilm(sb, userId, hit.tmdbId);
    if (!film) { out.introuvables.push(e.title); continue; }
    if (await addEntry(sb, userId, film.id, e)) out.ajoutees++; else out.doublons++;
  }
  return out;
}

export interface Proposition { row: DeadRow; hit: TmdbHit | null; confiance: Confiance; candidats: TmdbHit[] }

/** Dead Media : cherche pour chaque disque le film TMDB le plus probable, sans rien écrire. */
export async function proposerDeadMedia(rows: DeadRow[]): Promise<Proposition[]> {
  const out: Proposition[] = [];
  for (const row of rows) {
    const t = nettoyerTitreDeadMedia(row.title);
    let hits: TmdbHit[] = [];
    try {
      hits = row.year ? await searchMovies(t, row.year) : [];
      const sans = await searchMovies(t);
      hits = [...hits, ...sans.filter((h) => !hits.some((x) => x.tmdbId === h.tmdbId))];
    } catch { /* aucun candidat */ }
    const { hit, confiance } = choisirMeilleur(t, row.year, hits);
    out.push({ row, hit, confiance, candidats: hits.slice(0, 5) });
  }
  return out;
}

export interface DisqueAImporter { tmdbId: number; format: Format; upc: string | null; price: number | null; addedOn: string | null; steelbook: boolean; edition: string; region: string }
export interface ResumeDead { ajoutes: number; doublons: number; echecs: number }

export async function importerDeadMedia(sb: Sb, userId: string, items: DisqueAImporter[]): Promise<ResumeDead> {
  const out: ResumeDead = { ajoutes: 0, doublons: 0, echecs: 0 };
  for (const it of items) {
    const film = await ensureFilm(sb, userId, it.tmdbId);
    if (!film) { out.echecs++; continue; }
    if (it.upc) {
      const { data } = await sb.from("discs").select("id").in("barcode", variantes(it.upc)).limit(1);
      if (data?.length) { out.doublons++; continue; }
    }
    const { data: meme } = await sb.from("discs").select("id").eq("film_id", film.id).eq("format", it.format).limit(1);
    if (meme?.length) { out.doublons++; continue; }
    const extras = [it.steelbook ? "Steelbook" : null, it.edition && it.edition !== "Standard" && it.edition !== "Slipcover" ? it.edition : it.edition === "Slipcover" ? "Fourreau" : null].filter(Boolean).join(", ");
    const { error } = await sb.from("discs").insert({
      user_id: userId, film_id: film.id, format: it.format, barcode: it.upc, price: it.price, purchased_on: it.addedOn ?? undefined,
      region: it.region || null, extras: extras || null,
    });
    if (error) out.echecs++; else out.ajoutes++;
  }
  return out;
}
