"use client";
import { useState, useTransition } from "react";
import { IconSearch } from "@/components/Icons";
import { Poster } from "@/components/Poster";
import { useTmdbSearch } from "@/components/useTmdbSearch";
import { ajouterFilmAuDisque, retirerFilmDuDisque } from "@/lib/actions";

interface Film { filmId: string; title: string; year: number }

/** Compilation : les autres films du même disque (collection intégrale, coffret, double programme…). */
export function AjouterFilms({ discId, existants }: { discId: string; existants: Film[] }) {
  const [films, setFilms] = useState<Film[]>(existants);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();
  const { results, loading, error, term } = useTmdbSearch(q);
  const deja = new Set(films.map((f) => f.title));

  const ajouter = (tmdbId: number, title: string, year: number | null) =>
    start(async () => {
      const r = await ajouterFilmAuDisque(discId, tmdbId);
      if (r.error || !r.filmId) return setMsg(r.error ?? "Impossible d'ajouter ce film.");
      setMsg(""); setFilms((l) => [...l, { filmId: r.filmId!, title, year: year ?? 0 }]); setQ("");
    });
  const retirer = (filmId: string) =>
    start(async () => {
      const r = await retirerFilmDuDisque(discId, filmId);
      if (r.error) return setMsg(r.error);
      setMsg(""); setFilms((l) => l.filter((f) => f.filmId !== filmId));
    });

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-carte p-5">
      <div className="text-lg font-semibold">Ce disque contient d'autres films ?</div>
      <div className="text-[15px] leading-snug text-doux">Collection intégrale, coffret, double programme : ajoute chaque film du disque. Le prix se répartit entre eux.</div>
      {films.map((f) => (
        <div key={f.filmId} className="flex items-center justify-between gap-3 rounded-2xl bg-fond px-3.5 py-2.5">
          <div className="min-w-0 text-base font-semibold leading-tight">{f.title}{f.year ? <span className="font-normal text-doux"> · {f.year}</span> : null}</div>
          <button onClick={() => retirer(f.filmId)} aria-label={`Retirer ${f.title}`} className="min-h-11 flex-none rounded-full border-2 border-trait bg-transparent px-3.5 text-sm font-semibold text-white">Retirer</button>
        </div>
      ))}
      <div className="relative">
        <span className="absolute left-4 top-[15px]"><IconSearch /></span>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un film à ajouter" aria-label="Chercher un film à ajouter au disque" className="h-[52px] w-full rounded-2xl border-2 border-trait bg-fond pr-4 pl-12 text-[17px] text-white" />
      </div>
      {results.filter((r) => !deja.has(r.title)).slice(0, 6).map((r) => (
        <div key={r.tmdbId} className="flex items-center gap-3 rounded-[18px] bg-fond p-2.5">
          <Poster title={r.title} accent="D" posterPath={r.posterPath} sizes="48px" className="w-12 flex-none rounded-lg" />
          <div className="min-w-0 flex-1"><div className="text-base font-semibold leading-tight">{r.title}</div><div className="text-[13px] text-doux">{r.year ?? "Année inconnue"}</div></div>
          <button onClick={() => ajouter(r.tmdbId, r.title, r.year)} className="min-h-11 flex-none rounded-full bg-orange px-4 text-sm font-bold text-encre">Ajouter</button>
        </div>
      ))}
      {loading && <div role="status" className="text-sm text-doux">Recherche…</div>}
      {error && <div role="alert" className="text-sm text-doux">La recherche TMDB ne répond pas.</div>}
      {!loading && !error && term.length >= 2 && results.length === 0 && <div className="text-sm text-doux">Aucun résultat.</div>}
      {msg && <div role="alert" className="text-sm text-clair">{msg}</div>}
    </div>
  );
}
