"use client";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { Backdrop, Poster } from "@/components/Poster";
import { IconBarcode, IconNext, IconSearch, IconShuffle } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";
import { NiveauAtteint } from "@/components/NiveauAtteint";
import { CartePoints, Etiquette, Promotions } from "@/components/Points";
import type { Jeu } from "@/lib/jeu";
import { GENRES, buildRows, formatsDe, heroes, lien, parFilm, serieEnTuile } from "@/lib/suggest";
import { annee } from "@/lib/format";
import { anneesSerie } from "@/lib/series";
import type { Disc, Serie } from "@/lib/types";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Accueil({ discs, series = [], semaines, invite = false, jeu = null }: { discs: Disc[]; series?: Serie[]; semaines: number; invite?: boolean; jeu?: Jeu | null }) {
  const [q, setQ] = useState("");
  const [seed, setSeed] = useState<number | null>(null); // tiré au hasard à chaque visite, côté client
  const [idea, setIdea] = useState(0);
  const [cat, setCat] = useState<string | null>(null); // catégorie choisie : genre TMDB, « 4K UHD » ou « Tous »
  useEffect(() => { setSeed(Math.floor(Math.random() * 1e9)); }, []);

  const year = new Date().getFullYear();
  const films = useMemo(() => [...parFilm(discs), ...series.map(serieEnTuile)], [discs, series]); // un tuile par film, compilations dépliées
  const hero = useMemo(() => (seed === null ? [] : heroes(films, seed, year, { invite })), [films, seed, year, invite]);
  const rows = useMemo(() => (seed === null ? [] : buildRows(films, seed, year, 9, { invite })), [films, seed, year, invite]);
  // Les films vus cette année ne sont jamais suggérés, mais ils restent visibles sur l'étagère.
  const vusAnnee = useMemo(() => films.filter((d) => d.watched && annee(d.watched) === year).sort((a, b) => (b.watched ?? "").localeCompare(a.watched ?? "")), [films, year]);
  const h = hero.length ? hero[idea % hero.length] : null;

  // Catégories à parcourir : genres présents dans la collection (au moins 2 films) et formats.
  const categories = useMemo(() => {
    const n = new Map<string, number>();
    films.forEach((d) => d.genres.forEach((g) => n.set(g, (n.get(g) ?? 0) + 1)));
    const genres = [...n.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).map(([g]) => g);
    return ["Tous", ...(films.some((d) => d.serieId) ? ["Séries"] : []), ...genres, "4K UHD"];
  }, [films]);
  const parcourir = useMemo(() => {
    if (!cat) return [];
    const l = cat === "Tous" ? films : cat === "Séries" ? films.filter((d) => !!d.serieId) : cat === "4K UHD" ? films.filter((d) => formatsDe(d).includes("4K UHD")) : films.filter((d) => d.genres.includes(cat));
    return [...l].sort((a, b) => a.title.localeCompare(b.title, "fr"));
  }, [films, cat]);

  const term = norm(q.trim());
  const resultsSeries = term ? series.filter((x) => norm(`${x.title} ${x.creator}`).includes(term)) : [];
  const results = term ? films.filter((d) => !d.serieId).filter((d) => norm(`${d.title} ${d.director}`).includes(term)) : [];

  return (
    <>
      <div className="flex items-center justify-between px-5 lg:hidden py-3">
        <Logo as="h1" />
        {invite ? <span className="rounded-full bg-carte px-3.5 py-2.5 text-sm font-semibold">Profil invité</span> : <Link href="/stats" className="flex min-h-11 items-center rounded-full bg-carte px-3.5 text-sm font-semibold">{semaines} sem. de stock</Link>}
      </div>

      <div className="relative mx-5 lg:mx-0 mt-1.5">
        <span className="absolute left-4 top-[14px]"><IconSearch /></span>
        <input
          type="text" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Un titre, un réalisateur" aria-label="Chercher dans la collection"
          className="h-[50px] w-full lg:max-w-[520px] rounded-2xl border-2 border-trait bg-carte pr-4 pl-12 text-[17px] text-white"
        />
      </div>

      {discs.length === 0 ? (
        <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-3.5 rounded-3xl bg-carte p-[22px]">
          <div className="text-lg font-semibold leading-snug">{invite ? "La collection est vide." : "Ton étagère est vide."}</div>
          {!invite && <><div className="text-base leading-normal text-clair">Scanne un premier disque, ou importe ta collection Dead Media.</div>
          <Link href="/ajouter" className="flex min-h-[52px] items-center justify-center rounded-full bg-orange text-[17px] font-bold text-encre">Ajouter un disque</Link></>}
        </div>
      ) : term ? (
        <>
          <h2 className="mx-5 lg:mx-0 mt-7 mb-0 text-xl font-bold">{invite ? "Dans la collection" : "Dans ton étagère"}</h2>
          <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-2.5 lg:grid lg:grid-cols-3 lg:gap-4">
            {resultsSeries.map((x) => (
              <Link key={x.id} href={`/serie/${x.id}`} className="flex items-center gap-3.5 rounded-[20px] bg-carte p-3">
                <Poster title={x.title} accent={x.accent} posterPath={x.posterPath} sizes="80px" className="w-20 flex-none rounded-[10px]" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="text-lg font-semibold leading-tight">{x.title}</div>
                  <div className="text-sm text-doux">{[anneesSerie(x), x.creator, `${x.owned.length} saison${x.owned.length > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</div>
                </div>
                <span className="flex-none rounded-full bg-jaune px-2.5 py-[5px] text-xs font-bold text-encre">Série</span>
              </Link>
            ))}
            {results.map((r) => {
              return (
                <Link key={r.id} href={lien(r)} className="flex items-center gap-3.5 rounded-[20px] bg-carte p-3">
                  <Poster title={r.title} accent={r.accent} posterPath={r.posterPath} sizes="80px" className="w-20 flex-none rounded-[10px]" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="text-lg font-semibold leading-tight">{r.title}</div>
                    <div className="text-sm text-doux">{[r.year || null, r.director || null].filter(Boolean).join(" · ")}{(r.copies ?? []).some((c) => c.boxTitle) && ` · dans un coffret`}</div>
                  </div>
                  <span className="flex-none rounded-full bg-white px-2.5 py-[5px] text-xs font-bold text-encre">{formatsDe(r).map((f) => (f === "4K UHD" ? "4K" : f === "DVD" ? "DVD" : "BD")).join(" · ")}</span>
                </Link>
              );
            })}
          </div>
          {results.length === 0 && (
            <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3.5 rounded-3xl bg-carte p-[22px]">
              <div className="text-lg font-semibold leading-snug">Rien sur ton étagère pour « {q.trim()} ».</div>
              {!invite && <Link href="/ajouter" className="flex min-h-[52px] items-center justify-center rounded-full bg-orange text-[17px] font-bold text-encre">Ajouter ce disque</Link>}
            </div>
          )}
        </>
      ) : (
        <div className={`transition-opacity duration-300 ${h ? "opacity-100" : "opacity-0"}`}>
          <div role="group" aria-label="Catégories" className="rail mx-5 lg:mx-0 mt-3.5 gap-2">
            {categories.map((c) => {
              const on = (cat ?? "Tous") === c && cat !== null;
              return (
                <button key={c} aria-pressed={on} onClick={() => setCat(on ? null : c)}
                  className={`min-h-11 flex-none rounded-full border-2 px-4 text-[15px] font-semibold ${on ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>
                  {c === "Tous" ? "Tous les films" : (GENRES[c] ?? c)}
                </button>
              );
            })}
          </div>
          {cat ? (
            <div className="mx-5 lg:mx-0 mt-4">
              <h2 className="m-0 text-[22px] font-bold lg:font-display lg:text-[40px] lg:font-normal lg:uppercase">{cat === "Tous" ? "Tous les films" : (GENRES[cat] ?? cat)} · {parcourir.length}</h2>
              <div className="mt-3 grid grid-cols-3 gap-3 lg:grid-cols-6 lg:gap-4">
                {parcourir.map((t) => (
                  <Link key={t.filmId} href={lien(t)} aria-label={t.title} className="relative block">
                    <Poster title={t.title} accent={t.accent} posterPath={t.posterPath} sizes="(max-width: 1024px) 30vw, 200px" className="w-full rounded-xl" />
                    {jeu?.offres[t.filmId] && <Etiquette o={jeu.offres[t.filmId]} />}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
          <>
          {h && (
            <div className="relative mt-8 hidden aspect-video overflow-hidden rounded-[32px] bg-encre shadow-[0_24px_50px_rgba(12,9,16,.5)] lg:block">
              {h.disc.backdropPath && <Image src={`https://image.tmdb.org/t/p/w1280${h.disc.backdropPath}`} alt="" fill sizes="1184px" priority className="object-cover" />}
              <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(12,9,16,.9) 0%, rgba(12,9,16,.15) 45%, rgba(12,9,16,.55) 100%)" }} />
              <div className="absolute left-8 top-7 flex items-center gap-3 text-lg font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,.7)]">
                <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-encre">{formatsDe(h.disc).join(" et ")}</span>
                {h.meta.split(" · ").slice(1).join(" · ")}
              </div>
              <div className="absolute bottom-8 left-8 flex max-w-[55%] items-end">
                {h.disc.logoPath ? (
                  <Image src={`https://image.tmdb.org/t/p/${h.disc.logoPath.endsWith(".svg") ? "original" : "w500"}${h.disc.logoPath}`} alt={h.disc.title} width={500} height={200} className="max-h-40 w-auto max-w-full object-contain object-left-bottom drop-shadow-[0_2px_10px_rgba(0,0,0,.7)]" />
                ) : (
                  <h1 className="m-0 font-display text-[64px] font-normal uppercase leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,.7)]">{h.disc.title}</h1>
                )}
              </div>
              <div className="absolute bottom-8 right-8 flex gap-3.5">
                <Link href={lien(h.disc)} className="flex min-h-14 items-center justify-center rounded-2xl bg-white px-8 text-lg font-bold text-encre">Voir la fiche</Link>
                <button onClick={() => setIdea((i) => i + 1)} className="flex min-h-14 items-center justify-center gap-2.5 rounded-2xl border-0 bg-trait/90 px-7 text-lg font-semibold text-white"><IconShuffle />Autre idée</button>
              </div>
            </div>
          )}
          <div className="lg:hidden">
          <div className="lg:mx-0 lg:mt-8 lg:flex lg:items-center lg:gap-14 lg:rounded-[32px] lg:bg-[linear-gradient(120deg,#3a373b_0%,#232125_100%)] lg:p-10">
            <div className="mx-5 lg:mx-0 mt-3.5 flex flex-col gap-3 lg:mt-0 lg:w-[340px] lg:flex-none">
              {h ? (
                <Poster title={h.disc.title} accent={h.disc.accent} posterPath={h.disc.posterPath} className="rounded-[20px] lg:shadow-[0_24px_50px_rgba(12,9,16,.5)]" sizes="340px" priority />
              ) : (
                <div className="aspect-[2/3] rounded-[20px] bg-carte" />
              )}
              <div className="flex items-center gap-2 lg:hidden">
                {h && <span className="flex-none rounded-full bg-white px-2.5 py-[5px] text-xs font-bold text-encre">{formatsDe(h.disc).join(" et ")}</span>}
                <div className="min-w-0 text-xs font-semibold text-clair">{h ? h.meta.split(" · ").slice(1).join(" · ") : " "}</div>
              </div>
              <div className="flex gap-2 lg:hidden">
                <Link href={h ? lien(h.disc) : "#"} className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-white text-[15px] font-bold text-encre">Voir la fiche</Link>
                <button onClick={() => setIdea((i) => i + 1)} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border-0 bg-trait/90 text-[15px] font-semibold text-white">
                  <IconShuffle />Autre idée
                </button>
              </div>
            </div>
            <div className="mx-6 lg:mx-0 mt-3 text-[17px] font-medium leading-snug text-clair lg:hidden">{h?.line ?? " "}</div>
            {h && (
              <div className="hidden max-w-[560px] flex-1 flex-col gap-5 lg:flex">
                <div className="text-base font-semibold uppercase tracking-[.1em] text-doux">Pour toi ce soir</div>
                <h1 className="m-0 font-display text-[72px] font-normal uppercase leading-none">{h.disc.title}</h1>
                <div className="flex items-center gap-3 text-lg font-semibold text-clair">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-encre">{formatsDe(h.disc).join(" et ")}</span>
                  {h.meta.split(" · ").slice(1).join(" · ")}
                </div>
                <div className="text-2xl font-medium leading-snug">{h.line}</div>
                <div className="mt-2 flex gap-3.5">
                  <Link href={lien(h.disc)} className="flex min-h-14 items-center justify-center rounded-2xl bg-white px-8 text-lg font-bold text-encre">Voir la fiche</Link>
                  <button onClick={() => setIdea((i) => i + 1)} className="flex min-h-14 items-center justify-center gap-2.5 rounded-2xl border-0 bg-trait px-7 text-lg font-semibold text-white"><IconShuffle />Autre idée</button>
                </div>
              </div>
            )}
          </div>

          </div>

          {jeu && <><NiveauAtteint niveau={jeu.niveau} /><CartePoints jeu={jeu} /><Promotions jeu={jeu} /></>}

          {!invite && <Link href="/ajouter" className="mx-5 lg:mx-0 mt-3.5 flex min-h-16 items-center gap-3.5 rounded-[20px] bg-carte px-[18px]">
            <IconBarcode size={26} />
            <div className="flex-1 text-base font-semibold leading-snug">Un nouveau disque ? Scanne son code-barres.</div>
            <IconNext color="#cfcbd0" />
          </Link>}

          <div className="mx-5 lg:mx-0 mt-[26px] flex items-center justify-between gap-3">
            <h2 className="m-0 text-[22px] font-bold lg:font-display lg:text-[40px] lg:font-normal lg:uppercase lg:tracking-[.02em]">Pour ce soir</h2>
            <button onClick={() => { setSeed(Math.floor(Math.random() * 1e9)); setIdea(0); }} className="flex min-h-11 flex-none items-center gap-2 rounded-full border-2 border-trait bg-transparent px-4 text-[15px] font-semibold text-white">
              <IconShuffle />Mélanger
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-6">
            {rows.map((row, i) => (
              <Fragment key={row.title}>
              <section className="flex flex-col gap-2.5">
                <h3 className="mx-5 lg:mx-0 my-0 text-[17px] font-bold leading-tight lg:text-[22px]">{row.title}</h3>
                <div className="rail">
                  {row.films.map((t) => (
                    <Link key={t.filmId} href={lien(t)} aria-label={t.title} className="relative flex w-[190px] flex-none flex-col lg:w-[232px]">
                      <Backdrop title={t.title} accent={t.accent} backdropPath={t.backdropPath} logoPath={t.logoPath} format={formatsDe(t)} className="w-[190px] rounded-xl lg:w-[232px]" />
                      {jeu?.offres[t.filmId] && <Etiquette o={jeu.offres[t.filmId]} />}
                    </Link>
                  ))}
                </div>
              </section>
            {i === 0 && series.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h3 className="mx-5 lg:mx-0 my-0 text-[17px] font-bold leading-tight lg:text-[22px]">Tes séries · {series.length}</h3>
                <div className="rail">
                  {series.map((x) => (
                    <Link key={x.id} href={`/serie/${x.id}`} aria-label={x.title} className="flex w-[190px] flex-none flex-col lg:w-[232px]">
                      <Backdrop title={x.title} accent={x.accent} backdropPath={x.backdropPath} logoPath={x.logoPath} format={["Série"]} className="w-[190px] rounded-xl lg:w-[232px]" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {i === 0 && vusAnnee.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h3 className="mx-5 lg:mx-0 my-0 text-[17px] font-bold leading-tight lg:text-[22px]">Vus cette année · {vusAnnee.length}</h3>
                <div className="rail">
                  {vusAnnee.map((t) => (
                    <Link key={t.filmId} href={lien(t)} aria-label={t.title} className="flex w-[190px] flex-none flex-col lg:w-[232px]">
                      <Backdrop title={t.title} accent={t.accent} backdropPath={t.backdropPath} logoPath={t.logoPath} format={formatsDe(t)} className="w-[190px] rounded-xl lg:w-[232px]" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
              </Fragment>
            ))}
          </div>
          </>
          )}
        </div>
      )}
      <Footer invite={invite} />
    </>
  );
}
