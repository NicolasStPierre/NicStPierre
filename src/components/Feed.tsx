"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Footer } from "@/components/Footer";
import { IconHeart } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { Poster } from "@/components/Poster";
import { Title } from "@/components/Ui";
import { look } from "@/lib/accent";
import { addWishFromTmdb, toggleWish } from "@/lib/actions";
import { useTmdbSearch } from "@/components/useTmdbSearch";
import type { FeedPost } from "@/lib/types";

export function Feed({ posts, wishFilmIds }: { posts: FeedPost[]; wishFilmIds: string[] }) {
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [, start] = useTransition();
  const [wish, setWish] = useState<Set<string>>(new Set(wishFilmIds));
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [wishTmdb, setWishTmdb] = useState<Set<number>>(new Set());
  const { results, loading, error, term } = useTmdbSearch(q);
  const ajouter = (tmdbId: number) =>
    start(async () => {
      const r = await addWishFromTmdb(tmdbId);
      if (r.error || !r.filmId) return setMsg("Impossible d'ajouter ce film.");
      setMsg(""); setWish((s) => new Set(s).add(r.filmId!)); setWishTmdb((s) => new Set(s).add(tmdbId));
    });

  const toggle = (filmId: string) => {
    const on = !wish.has(filmId);
    setWish((s) => { const n = new Set(s); if (on) n.add(filmId); else n.delete(filmId); return n; });
    start(async () => {
      const r = await toggleWish(filmId, on);
      if (r.error) { setWish((s) => { const n = new Set(s); if (on) n.delete(filmId); else n.add(filmId); return n; }); setMsg("Impossible de modifier la wishlist."); }
    });
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 lg:px-0 py-3">
        <Logo />
        <Link href="/wishlist" className="flex min-h-11 items-center rounded-full bg-jaune px-4 text-sm font-semibold text-encre">Wishlist · {wish.size}</Link>
      </div>
      <Title>Ton feed</Title>
      <div className="mx-5 lg:mx-0 mt-1.5 text-[15px] leading-snug text-doux">Ce que tu regardes sur Letterboxd. Un film te donne envie ? Un tap et il rejoint ta wishlist.</div>

      <div className="mx-5 lg:mx-0 mt-4 rounded-[20px] bg-carte p-3.5">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un film" placeholder="Cherche un film pour ta wishlist" className="h-12 w-full rounded-[14px] border-2 border-trait bg-fond px-3.5 text-base text-white" />
        {loading && <div role="status" className="mt-2 text-sm text-doux">Recherche…</div>}
        {error && <div role="alert" className="mt-2 text-sm text-doux">La recherche TMDB ne répond pas.</div>}
        {!loading && !error && term.length >= 2 && results.length === 0 && <div className="mt-2 text-sm text-doux">Aucun résultat.</div>}
        {results.length > 0 && (
          <div className="mt-3 flex flex-col gap-2.5">
            {results.map((r) => (
              <div key={r.tmdbId} className="flex items-center gap-3 rounded-[14px] bg-fond p-2.5">
                <Poster title={r.title} accent="D" posterPath={r.posterPath} sizes="48px" className="w-12 flex-none rounded-lg" />
                <div className="min-w-0 flex-1"><div className="text-base font-semibold leading-tight">{r.title}</div><div className="mt-0.5 text-[13px] text-doux">{r.year ?? "Année inconnue"}</div></div>
                <button onClick={() => ajouter(r.tmdbId)} disabled={wishTmdb.has(r.tmdbId)} className="min-h-11 flex-none rounded-full border-2 border-orange bg-orange px-3.5 text-sm font-bold text-encre disabled:border-trait disabled:bg-transparent disabled:text-white">
                  {wishTmdb.has(r.tmdbId) ? "Ajouté ✓" : "+ Wishlist"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {msg && <div role="status" className="mx-5 lg:mx-0 mt-2 text-sm text-doux">{msg}</div>}

      <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-3.5">
        {posts.map((p) => {
          const l = p.accent === "L" ? { a: "#4d494f", fg: "#ffffff" } : { a: look(p.accent).a, fg: look(p.accent).fg };
          const on = !!liked[p.id];
          const film = p.film;
          const canWish = !!film && !film.discId;
          const wished = film ? wish.has(film.filmId) : false;
          return (
            <article key={p.id} className="flex flex-col gap-3 rounded-[22px] bg-carte p-4">
              <div className="flex items-center gap-3">
                <div aria-hidden className="flex size-11 flex-none items-center justify-center rounded-full font-display text-xl" style={{ background: l.a, color: l.fg }}>{p.letter}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-base font-semibold">{p.name}</span><span className="rounded-full bg-white px-2 py-[3px] text-[11px] font-bold text-encre">{p.tag}</span></div>
                  <div className="mt-0.5 text-[13px] text-doux">{p.time}</div>
                </div>
              </div>
              <div className="text-base leading-normal">{p.text}</div>
              {film && (
              <div className="flex items-center gap-2.5 rounded-[14px] bg-fond p-2.5">
                <Link href={film.discId ? `/disque/${film.discId}` : film.wishId ? `/wishlist/${film.wishId}` : "/feed"} className="flex min-w-0 flex-1 items-center gap-3">
                  <Poster title={film.title} accent={film.accent} posterPath={film.posterPath} sizes="64px" className="w-16 flex-none rounded-lg" />
                  <div className="min-w-0"><div className="text-base font-semibold">{film.title}</div><div className="mt-0.5 text-[13px] text-doux">{film.sub}</div></div>
                </Link>
                {film.discId && <span className="max-w-[70px] flex-none text-right text-xs font-semibold leading-tight text-doux">Dans ta collection</span>}
                {canWish && (
                  <button onClick={() => toggle(film.filmId)} aria-pressed={wished} className={`min-h-11 flex-none rounded-full px-3.5 text-sm font-bold ${wished ? "border-2 border-trait bg-transparent text-white" : "border-2 border-orange bg-orange text-encre"}`}>
                    {wished ? "Ajouté ✓" : "+ Wishlist"}
                  </button>
                )}
              </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => setLiked({ ...liked, [p.id]: !on })} aria-pressed={on} aria-label="J'aime" className="flex min-h-11 items-center gap-2 rounded-full border-2 border-trait bg-transparent px-4 text-[15px] font-semibold text-white">
                  <IconHeart filled={on} />{on ? 1 : 0}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <Footer />
    </>
  );
}
