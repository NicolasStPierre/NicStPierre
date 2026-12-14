import "server-only";

export interface NotesPubliques { tmdb: number | null; tmdbVotes: number | null; lb: number | null; lbVotes: number | null }

/** Note moyenne TMDB (sur 10) : champ vote_average de la fiche. */
async function noteTmdb(tmdbId: number): Promise<{ n: number | null; v: number | null }> {
  const k = process.env.TMDB_API_KEY;
  if (!k) return { n: null, v: null };
  const url = new URL(`https://api.themoviedb.org/3/movie/${tmdbId}`);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`; else url.searchParams.set("api_key", k);
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!r.ok) return { n: null, v: null };
  const j = (await r.json()) as { vote_average?: number; vote_count?: number };
  return j.vote_count ? { n: Math.round((j.vote_average ?? 0) * 10) / 10, v: j.vote_count } : { n: null, v: null };
}

/** Note moyenne Letterboxd (sur 5) : lue dans les données structurées de la page publique du film. */
async function noteLetterboxd(tmdbId: number): Promise<{ n: number | null; v: number | null }> {
  const r = await fetch(`https://letterboxd.com/tmdb/${tmdbId}/`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; GastonClub)" }, redirect: "follow", signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!r.ok) return { n: null, v: null };
  const m = (await r.text()).match(/"aggregateRating":\{[^}]*?"ratingValue":([\d.]+)[^}]*?\}/);
  if (!m) return { n: null, v: null };
  const count = m[0].match(/"ratingCount":(\d+)/)?.[1];
  const n = Number(m[1]);
  return Number.isFinite(n) ? { n, v: count ? Number(count) : null } : { n: null, v: null };
}

export async function chargerNotes(tmdbId: number): Promise<NotesPubliques> {
  const [t, l] = await Promise.all([noteTmdb(tmdbId).catch(() => ({ n: null, v: null })), noteLetterboxd(tmdbId).catch(() => ({ n: null, v: null }))]);
  return { tmdb: t.n, tmdbVotes: t.v, lb: l.n, lbVotes: l.v };
}
