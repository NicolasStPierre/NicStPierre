"use client";
import { useEffect, useState } from "react";
import type { TmdbHit } from "@/lib/tmdb-types";

/** Recherche TMDB avec délai de frappe et annulation des requêtes périmées. */
export function useTmdbSearch(q: string, kind: "films" | "series" = "films") {
  const [results, setResults] = useState<TmdbHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) { setResults([]); setLoading(false); setError(false); return; }
    const ctl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/tmdb/search?q=${encodeURIComponent(term)}&kind=${kind}`, { signal: ctl.signal });
        if (!r.ok) throw new Error();
        setResults((await r.json()).results);
        setError(false);
      } catch (e) {
        if ((e as Error).name !== "AbortError") { setError(true); setResults([]); }
      } finally {
        if (!ctl.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [term, kind]);

  return { results, loading, error, term };
}
