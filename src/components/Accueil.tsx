"use client";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { Backdrop, Poster } from "@/components/Poster";
import { IconSearch, IconShuffle } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";
import { NiveauAtteint } from "@/components/NiveauAtteint";
import { AutresPromos, Bande, ModePromoAccueil, BandeAffiche, MeilleuresAffaires, Prix, PucesPromos, Tuile, Vedette, type VedetteDonnees } from "@/components/Promos";
import type { Jeu, Offre } from "@/lib/jeu";
import type { FilmAffiche } from "@/lib/salle";
import { GENRES, buildRows, formatsDe, heroes, lien, parFilm, serieEnTuile } from "@/lib/suggest";
import { annee } from "@/lib/format";
import { anneesSerie } from "@/lib/series";
import type { Disc, Serie } from "@/lib/types";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Accueil({ discs, series = [], semaines, invite = false, jeu = null, affiche = [] }: { discs: Disc[]; series?: Serie[]; semaines: number; invite?: boolean; jeu?: Jeu | null; affiche?: FilmAffiche[] }) {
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

  // Les rangées de « Pour ce soir » ne répètent pas ce que la vedette, les affaires et les bandes montrent déjà.
  const montres = useMemo(() => new Set(jeu?.montres ?? []), [jeu]);
  const rowsLibres = useMemo(() => rows.map((r) => ({ ...r, films: r.films.filter((f) => !montres.has(f.filmId)) })).filter((r) => r.films.length >= 2), [rows, montres]);
  const enOffre = (d: Disc): Offre => ({ filmId: d.filmId, titre: d.title, base: 0, points: 0, promos: [], posterPath: d.posterPath ?? null, backdropPath: d.backdropPath ?? null, logoPath: d.logoPath ?? null, accent: d.accent, formats: formatsDe(d), depuis: null });
  const vedette = useMemo<VedetteDonnees | null>(() => {
    const o = jeu?.vedette;
    if (o) {
      const depuis = o.depuis ?? 0, duree = depuis >= 365 ? `${Math.floor(depuis / 365)} an${depuis >= 730 ? "s" : ""}` : `${Math.max(1, Math.floor(depuis / 30))} mois`;
      return {
        filmId: o.filmId, titre: o.titre, posterPath: o.posterPath, backdropPath: o.backdropPath, logoPath: o.logoPath, accent: o.accent, points: o.points, avant: o.base < o.points ? o.base : undefined,
        kicker: `${o.promos[0] ?? "Ton film de ce soir"}${o.formats.includes("4K UHD") ? " · 4K" : ""}`,
        texte: o.depuis !== null && depuis >= 45 ? `Dans ta pile depuis ${duree}.` : "Pas encore vu sur disque.", apres: jeu.points + o.points,
      };
    }
    if (!h) return null;
    const v = jeu?.valeurs[h.disc.filmId];
    return { filmId: h.disc.filmId, titre: h.disc.title, posterPath: h.disc.posterPath ?? null, backdropPath: h.disc.backdropPath ?? null, logoPath: h.disc.logoPath ?? null, accent: h.disc.accent, points: v, kicker: `Pour toi ce soir · ${formatsDe(h.disc).join(" et ")}`, texte: h.line, apres: v !== undefined && jeu ? jeu.points + v : undefined };
  }, [jeu, h]);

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
  // La recherche porte sur le titre, le réalisateur, le genre, l'année et le format ; chaque mot doit se retrouver quelque part (« action cruise », « 4k 1999 »).
  const mots = term.split(/\s+/).filter(Boolean);
  const touche = (champs: string, titre: string) => (mots.every((m) => norm(champs).includes(m)) ? (mots.every((m) => norm(titre).includes(m)) ? 2 : 1) : 0);
  const genresDe = (g: string[]) => g.flatMap((x) => [x, GENRES[x] ?? x]).join(" ");
  const classer = <T,>(l: [T, number][]) => l.filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x); // le titre d'abord, le reste ensuite (l'ordre d'origine est gardé)
  const resultsSeries = term ? classer(series.map((x) => [x, touche(`${x.title} ${x.creator} ${genresDe(x.genres)} Série`, `${x.title} ${x.creator}`)] as [typeof x, number])) : [];
  const results = term ? classer(films.filter((d) => !d.serieId).map((d) => [d, touche(`${d.title} ${d.director} ${genresDe(d.genres)} ${d.year || ""} ${formatsDe(d).join(" ")}`, `${d.title} ${d.director}`)] as [Disc, number])) : [];

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3 lg:hidden">
        <Logo as="h1" />
        {invite ? <span className="rounded-full bg-carte px-3.5 py-2.5 text-sm font-semibold">Profil invité</span>
          : jeu ? <Link href="/niveaux" aria-label={`Niveau ${jeu.niveau.n}, ${jeu.points} points`} className="flex min-h-11 flex-col items-end justify-center rounded-[14px] bg-carte px-3.5 py-1.5 leading-[1.1]">
              <small className="text-[11px] font-bold uppercase tracking-[.08em] text-doux">Niv. {jeu.niveau.n}</small>
              <b className="text-[17px]">{jeu.points} pts</b>
            </Link>
          : <Link href="/stats" className="flex min-h-11 items-center rounded-full bg-carte px-3.5 text-sm font-semibold">{semaines} sem. de stock</Link>}
      </div>

      <div className="relative mx-5 lg:mx-0 mt-1.5">
        <span className="absolute left-4 top-[14px]"><IconSearch /></span>
        <input
          type="text" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Un titre, un réalisateur, un genre" aria-label="Chercher dans la collection"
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
          <div role="group" aria-label="Catégories" className="defile mt-3.5 flex gap-2 overflow-x-auto overflow-y-hidden px-5 lg:px-0">
            <button aria-pressed={cat === null} onClick={() => setCat(null)}
              className={`flex min-h-11 flex-none items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-semibold ${cat === null ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>
              <span aria-hidden>★</span>Aujourd'hui
            </button>
            {cat === null && jeu && <PucesPromos promos={jeu.promos} autres={jeu.autres} />}
            {categories.map((c) => {
              const on = cat === c;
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
                    {jeu?.offres[t.filmId] && <Prix dedans pts={jeu.offres[t.filmId].points} avant={jeu.offres[t.filmId].base} ton="fond" etroit />}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
          <>
          {jeu && <NiveauAtteint niveau={jeu.niveau} />}
          {jeu?.modePromo && <ModePromoAccueil s={jeu.modePromo} />}
          {vedette && <Vedette v={vedette} />}
          {jeu && <MeilleuresAffaires films={jeu.meilleures} />}
          {jeu?.promos.map((p, i) => <Bande key={p.special.id} p={p} index={i} jeu={jeu} affiche={affiche} />)}
          {jeu && !jeu.promos.some((p) => p.disposition === "affiche") && <BandeAffiche films={affiche} jeu={jeu} />}
          {jeu && <AutresPromos promos={jeu.autres} />}

          <div className="mx-5 mt-[34px] flex items-start justify-between gap-3 lg:mx-0 lg:mt-12">
            <div>
              <h2 className="m-0 text-[22px] font-bold lg:font-display lg:text-[40px] lg:font-normal lg:uppercase lg:tracking-[.02em]">Pour ce soir</h2>
              <p className="m-0 mt-0.5 text-[13px] text-doux lg:text-base">{jeu ? "Le reste de ta collection, classé par points à gagner" : "Des idées dans la collection"}</p>
            </div>
            <button onClick={() => { setSeed(Math.floor(Math.random() * 1e9)); setIdea(0); }} className="flex min-h-11 flex-none items-center gap-2 rounded-full border-2 border-trait bg-transparent px-4 text-[15px] font-semibold text-white">
              <IconShuffle />Mélanger
            </button>
          </div>

          <div className="mt-2 flex flex-col gap-3">
            {rowsLibres.map((row, i) => (
              <Fragment key={row.title}>
              <section className="flex flex-col">
                <h3 className="mx-5 mb-0 mt-3 text-[17px] font-bold leading-tight lg:mx-0 lg:text-[22px]">{row.title}</h3>
                <div className="defile defile-large flex gap-2.5 overflow-x-auto overflow-y-hidden px-5 -mt-5 pb-1 pt-11 lg:-mt-6 lg:px-0 lg:pt-12">
                  {row.films.map((t) => {
                    const o = enOffre(t), promo = jeu?.offres[t.filmId];
                    return <Tuile key={t.filmId} o={o} forme="w" ton={promo ? "fond" : "neutre"} format sansPrix={!jeu} plus={!promo} pts={promo ? promo.points : jeu?.valeurs[t.filmId]} avant={promo?.base} className="w-[200px] flex-none lg:w-[232px]" />;
                  })}
                </div>
              </section>
            {i === 0 && series.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h3 className="mx-5 my-0 text-[17px] font-bold leading-tight lg:mx-0 lg:text-[22px]">Tes séries · {series.length}</h3>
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
                <h3 className="mx-5 my-0 text-[17px] font-bold leading-tight lg:mx-0 lg:text-[22px]">Vus cette année · {vusAnnee.length}</h3>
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

          <button onClick={() => { setCat("Tous"); window.scrollTo({ top: 0 }); }} className="mx-5 mt-7 flex min-h-14 w-[calc(100%-2.5rem)] items-center justify-between rounded-2xl border-2 border-trait bg-transparent px-5 text-[17px] font-bold text-white lg:mx-0 lg:w-full">
            Voir toute ma collection<span className="text-sm font-medium text-doux">{films.length} films →</span>
          </button>
          </>
          )}
        </div>
      )}
      <Footer invite={invite} />
    </>
  );
}
