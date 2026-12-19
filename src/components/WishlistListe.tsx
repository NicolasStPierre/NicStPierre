"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Poster } from "@/components/Poster";
import { Title } from "@/components/Ui";
import { addWishFromTmdb } from "@/lib/actions";
import { scoreFr, verdict } from "@/lib/scoring";
import { useTmdbSearch } from "@/components/useTmdbSearch";
import { AchatsSuggeres } from "@/components/AchatsSuggeres";
import type { Achat } from "@/lib/achats";
import type { WishItem } from "@/lib/types";

const FILTRES = ["Tous", "Oui, fonce", "À voir d'abord"];
const PUCE = { go: "bg-jaune", maybe: "bg-bleu", wait: "bg-white", see: "bg-white" } as const;

export function WishlistListe({ items, achats = [] }: { items: WishItem[]; achats?: Achat[] }) {
  const [f, setF] = useState(0);
  const [q, setQ] = useState("");
  const [ajoutes, setAjoutes] = useState<Set<number>>(new Set()); // ajoutés depuis la recherche, avant que la liste ne se rafraîchisse
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const { results, loading, error, term } = useTmdbSearch(q);
  const deja = new Set(items.flatMap((w) => (w.tmdbId ? [w.tmdbId] : [])));
  const ajouter = (tmdbId: number) =>
    start(async () => {
      const r = await addWishFromTmdb(tmdbId);
      if (r.error || !r.filmId) return setMsg("Impossible d'ajouter ce film. Réessaie.");
      setMsg(""); setAjoutes((s) => new Set(s).add(tmdbId));
    });
  const all = items
    .map((w) => ({ w, v: verdict(w) }))
    .sort((a, b) => Number(a.v.key === "see") - Number(b.v.key === "see") || b.v.n - a.v.n);
  const shown = all.filter(({ v }) => f === 0 || (f === 1 ? v.key === "go" : v.key === "see"));
  const nGo = all.filter(({ v }) => v.key === "go").length;
  const nSee = all.filter(({ v }) => v.key === "see").length;

  return (
    <>
      <div className="flex items-center px-5 lg:px-0 py-3"><Logo /></div>
      <Title>Wishlist</Title>

      <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-2 rounded-[28px] bg-jaune p-[22px] text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Sur ta wishlist</div>
        <div className="flex items-baseline gap-2.5"><span className="font-display text-[80px] leading-none">{all.length}</span><span className="text-xl font-semibold">films</span></div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-encre px-3 py-1.5 text-[13px] font-bold text-white">{nGo} oui, fonce</span>
          <span className="rounded-full bg-encre px-3 py-1.5 text-[13px] font-bold text-white">{nSee} à voir d'abord</span>
        </div>
      </div>

      <div className="mx-5 lg:mx-0 mt-3.5 rounded-[20px] bg-carte p-3.5">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un film à ajouter à la wishlist" placeholder="Cherche un film à ajouter" className="h-12 w-full rounded-[14px] border-2 border-trait bg-fond px-3.5 text-base text-white" />
        {loading && <div role="status" className="mt-2 text-sm text-doux">Recherche…</div>}
        {error && <div role="alert" className="mt-2 text-sm text-doux">La recherche TMDB ne répond pas.</div>}
        {!loading && !error && term.length >= 2 && results.length === 0 && <div className="mt-2 text-sm text-doux">Aucun résultat.</div>}
        {msg && <div role="alert" className="mt-2 text-sm text-doux">{msg}</div>}
        {results.length > 0 && (
          <div className="mt-3 flex flex-col gap-2.5 lg:grid lg:grid-cols-2">
            {results.map((r) => {
              const dedans = deja.has(r.tmdbId) || ajoutes.has(r.tmdbId);
              return (
                <div key={r.tmdbId} className="flex items-center gap-3 rounded-[14px] bg-fond p-2.5">
                  <Poster title={r.title} accent="D" posterPath={r.posterPath} sizes="48px" className="w-12 flex-none rounded-lg" />
                  <div className="min-w-0 flex-1"><div className="text-base font-semibold leading-tight">{r.title}</div><div className="mt-0.5 text-[13px] text-doux">{r.year ?? "Année inconnue"}</div></div>
                  <button onClick={() => ajouter(r.tmdbId)} disabled={dedans || pending} className="min-h-11 flex-none rounded-full border-2 border-orange bg-orange px-3.5 text-sm font-bold text-encre disabled:border-trait disabled:bg-transparent disabled:text-white">
                    {dedans ? "Dans ta wishlist ✓" : "+ Wishlist"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div role="group" aria-label="Filtrer la wishlist" className="mx-5 lg:mx-0 mt-3.5 flex gap-2">
        {FILTRES.map((label, i) => (
          <button key={label} aria-pressed={f === i} onClick={() => setF(i)} className={`min-h-12 flex-1 rounded-[14px] border-0 text-[15px] font-semibold ${f === i ? "bg-white text-encre" : "bg-carte text-white"}`}>{label}</button>
        ))}
      </div>

      <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:gap-4">
        {shown.map(({ w, v }) => (
          <Link key={w.id} href={`/wishlist/${w.id}`} className="flex items-center gap-3.5 rounded-[22px] bg-carte p-3.5">
            <Poster title={w.title} accent={w.accent} posterPath={w.posterPath} sizes="64px" className="w-16 flex-none rounded-[10px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="text-lg font-semibold leading-tight">{w.title}</div>
              <div><span className={`rounded-full px-2.5 py-1 text-xs font-bold text-encre ${PUCE[v.key]}`}>{v.label}</span></div>
              <div className="text-[13px] leading-snug text-doux">{w.why}</div>
            </div>
            <div className="flex-none text-right"><div className="font-display text-4xl leading-none">{scoreFr(v.n)}</div><div className="text-xs text-doux">sur 10</div></div>
          </Link>
        ))}
        {shown.length === 0 && <div className="rounded-3xl bg-carte p-5 text-base">{items.length === 0 ? "Ta wishlist est vide. Cherche un film ci-dessus pour l'ajouter." : "Aucun film dans ce filtre."}</div>}
      </div>
      <AchatsSuggeres achats={achats} />
      <Footer />
    </>
  );
}
