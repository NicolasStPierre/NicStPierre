"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Backdrop } from "@/components/Poster";
import { Title } from "@/components/Ui";
import { toggleWish } from "@/lib/actions";
import type { FeedPost } from "@/lib/types";

const TMDB = "https://image.tmdb.org/t/p";
export type Semaine = { points: number; disque: number; saisons: number; cinema: number; ailleurs: number };

const FILL = new Set(["au cinéma", "premier visionnement", "revoyure", "disque neuf", "disque oublié", "pas dans ta collection", "vu avant l'achat du disque"]);
const LIBELLE: Record<string, string> = { "au cinéma": "Au cinéma", "premier visionnement": "Premier visionnement", revoyure: "Revoyure", "disque neuf": "Disque neuf", "disque oublié": "Disque oublié", "pas dans ta collection": "Pas sur disque", "vu avant l'achat du disque": "Vu avant l'achat" };
const maj = (t: string) => LIBELLE[t] ?? t.charAt(0).toUpperCase() + t.slice(1);
const pts = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);
/** « Samedi 13 décembre » → « Sam. 13 déc. » (sur ordinateur, le jour est dans chaque carte) */
const court = (l: string) => (l === "Aujourd'hui" || l === "Hier" ? l : l.split(" ").map((m, i, a) => (i === 1 || m.length <= 4 ? m : `${m.slice(0, 3)}.`)).join(" "));
const PILULE = "rounded-full px-3 py-[5px] text-[13px] font-bold";

function Carte({ p, wished, onToggle }: { p: FeedPost; wished: boolean; onToggle: (id: string) => void }) {
  const film = p.film;
  if (!film) {
    return (
      <article className="rounded-[22px] bg-carte p-4 lg:p-5">
        <div className="text-[13px] text-doux">{p.jourLabel} · {p.heure}</div>
        <div className="mt-1 text-base leading-snug">{p.text}</div>
      </article>
    );
  }
  const g = p.gain;
  const raisons = g ? [...new Set(g.raisons)] : [];
  const pleines = raisons.filter((r) => FILL.has(r));
  const autres = raisons.filter((r) => !FILL.has(r) && !/^\d+ films ce jour-là$/.test(r));
  const pasPossede = !film.discId;
  return (
    <article className="overflow-hidden rounded-[22px] bg-carte">
      <Link href={film.discId ? `/film/${film.filmId}` : film.wishId ? `/wishlist/${film.wishId}` : "/feed"} className="block" aria-label={film.title}>
        <div className="relative aspect-video bg-encre">
          {film.backdropPath
            ? <Image src={`${TMDB}/w780${film.backdropPath}`} alt="" fill sizes="(max-width: 1024px) 100vw, 400px" className="object-cover" />
            : <Backdrop title={film.title} accent={film.accent} backdropPath={null} className="absolute inset-0" sizes="400px" />}
          {g && (
            <span className={`absolute right-2.5 top-2.5 flex items-baseline gap-1 rounded-[14px] px-[11px] pb-[6px] pt-[5px] shadow-[0_3px_10px_rgba(12,9,16,.45)] ${g.points < 0 ? "bg-neutre text-white" : "bg-orange text-encre"}`}>
              <b className="font-display text-[34px] font-normal leading-none lg:text-[40px]">{pts(g.points)}</b><small className="text-xs font-extrabold">PTS</small>
            </span>
          )}
        </div>
      </Link>
      <div className="px-4 pb-4 pt-3.5">
        <h3 className="font-display text-[22px] font-normal uppercase leading-[1.1] lg:text-2xl">{film.title}</h3>
        <div className="mt-1.5 text-[15px] font-semibold text-clair">
          {p.etoiles && <span>{p.etoiles} </span>}
          <span className="font-medium text-doux">· <span className="hidden lg:inline">{court(p.jourLabel)}, </span>{p.heure}</span>
        </div>
        {p.note && <div className="mt-1.5 text-sm leading-snug text-doux">{p.note}</div>}
        {(pleines.length > 0 || autres.length > 0 || film.discId) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pleines.map((r) => <span key={r} className={`${PILULE} bg-encre text-white`}>{maj(r)}</span>)}
            {film.discId && <span className={`${PILULE} border-2 border-trait px-[10px] py-[3px] font-semibold`}>{film.sub}</span>}
            {autres.map((r) => <span key={r} className={`${PILULE} border-2 border-trait px-[10px] py-[3px] font-semibold`}>{maj(r)}</span>)}
          </div>
        )}
        {pasPossede && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-fond py-2.5 pl-3.5 pr-2.5">
            <span className="text-[13px] leading-tight text-doux"><b className="block text-[15px] font-semibold text-white">Pas dans ta collection</b>{film.sub.startsWith("Indice") ? film.sub : film.wishId ? "Dans ta wishlist" : ""}</span>
            <button onClick={() => onToggle(film.filmId)} aria-pressed={wished} className={`min-h-11 flex-none rounded-full px-4 text-[15px] font-bold ${wished ? "border-2 border-trait bg-transparent text-white" : "border-2 border-orange bg-orange text-encre"}`}>
              {wished ? "Ajouté ✓" : "+ Wishlist"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function Feed({ posts, wishFilmIds, semaine }: { posts: FeedPost[]; wishFilmIds: string[]; semaine: Semaine }) {
  const [, start] = useTransition();
  const [wish, setWish] = useState<Set<string>>(new Set(wishFilmIds));
  const [msg, setMsg] = useState("");

  const toggle = (filmId: string) => {
    const on = !wish.has(filmId);
    setWish((s) => { const n = new Set(s); if (on) n.add(filmId); else n.delete(filmId); return n; });
    start(async () => {
      const r = await toggleWish(filmId, on);
      if (r.error) { setWish((s) => { const n = new Set(s); if (on) n.delete(filmId); else n.add(filmId); return n; }); setMsg("Impossible de modifier la wishlist."); }
    });
  };

  // Regroupés par jour (sur mobile, un titre par jour ; sur ordinateur, une grille continue)
  const jours: { jour: string; label: string; items: FeedPost[] }[] = [];
  for (const p of posts) {
    const dernier = jours[jours.length - 1];
    if (dernier && dernier.jour === p.jour) dernier.items.push(p);
    else jours.push({ jour: p.jour, label: p.jourLabel, items: [p] });
  }
  const bilan = [
    { n: semaine.disque, t: semaine.disque > 1 ? "films sur disque" : "film sur disque" },
    { n: semaine.saisons, t: semaine.saisons > 1 ? "saisons de série" : "saison de série" },
    { n: semaine.cinema, t: "au cinéma" },
    { n: semaine.ailleurs, t: "ailleurs" },
  ].filter((x) => x.n > 0);

  return (
    <>
      <div className="flex items-center justify-between px-5 lg:px-0 py-3">
        <Logo />
        <Link href="/wishlist" className="ml-auto flex min-h-11 items-center rounded-full bg-jaune px-4 text-sm font-semibold text-encre">Wishlist · {wish.size}</Link>
      </div>
      <Title>Ton feed</Title>
      <div className="mx-5 lg:mx-0 mt-1.5 text-[15px] leading-snug text-doux lg:text-lg">Ce que tu regardes sur Letterboxd, et ce que chaque film t&apos;a rapporté.</div>

      <section className="mx-5 mt-[18px] rounded-[28px] bg-orange p-[22px] pb-5 text-encre lg:mx-0 lg:mt-5 lg:flex lg:items-end lg:justify-between lg:gap-10 lg:px-9 lg:py-[30px]">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-[.1em]">Cette semaine</div>
          <div className="mt-1 flex items-baseline gap-2"><b className="font-display text-[84px] font-normal leading-none lg:text-[130px]">{pts(semaine.points)}</b><span className="text-[22px] font-extrabold uppercase lg:text-3xl">pts</span></div>
        </div>
        {bilan.length > 0 && (
          <ul className="mt-3.5 flex flex-wrap gap-2 lg:mt-0 lg:justify-end">
            {bilan.map((x) => <li key={x.t} className="rounded-full bg-encre px-[13px] py-[7px] text-sm font-semibold text-white lg:px-[18px] lg:py-2.5 lg:text-[17px]"><b className="font-extrabold">{x.n}</b> {x.t}</li>)}
          </ul>
        )}
      </section>
      {msg && <div role="status" className="mx-5 lg:mx-0 mt-2 text-sm text-doux">{msg}</div>}

      {posts.length === 0 && <div className="mx-5 lg:mx-0 mt-6 rounded-[24px] bg-carte p-5 text-doux">Rien pour l&apos;instant. Dès que tu notes un film sur Letterboxd, il apparaît ici.</div>}

      <div className="mx-5 mb-4 lg:mx-0 lg:mt-7 lg:grid lg:grid-cols-3 lg:gap-4">
        {jours.map((j) => (
          <section key={j.jour} className="mt-7 lg:mt-0 lg:contents">
            <h2 className="text-[22px] font-bold lg:hidden">{j.label}</h2>
            <div className="mt-3 flex flex-col gap-3.5 lg:mt-0 lg:contents">
              {j.items.map((p) => <Carte key={p.id} p={p} wished={p.film ? wish.has(p.film.filmId) : false} onToggle={toggle} />)}
            </div>
          </section>
        ))}
      </div>
      <Footer />
    </>
  );
}
