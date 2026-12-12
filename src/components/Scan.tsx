"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Footer } from "@/components/Footer";
import { IconBack, IconSearch } from "@/components/Icons";
import { Poster } from "@/components/Poster";
import { Title } from "@/components/Ui";
import { addDisc } from "@/lib/actions";
import { aujourdhui, duree } from "@/lib/format";
import { useTmdbSearch } from "@/components/useTmdbSearch";
import type { TmdbFilm, TmdbHit } from "@/lib/tmdb-types";
import type { Format } from "@/lib/types";

const EDITIONS: Format[] = ["4K UHD", "Blu-ray"];
// Aide de test, remplacée par le vrai scan à l'étape 4 : Blade Runner 2049 en 4K.
const SIMULATION: TmdbHit = { tmdbId: 335984, title: "Blade Runner 2049", originalTitle: "Blade Runner 2049", year: 2017, posterPath: null, backdropPath: null };
interface Choix { hit: TmdbHit; format: Format; film: TmdbFilm | null }

const btnGhost = "flex min-h-[52px] w-full items-center justify-center rounded-full border-2 border-trait bg-transparent text-base font-semibold text-white";
const btnOrange = "flex min-h-[52px] w-full items-center justify-center rounded-full border-0 bg-orange text-[17px] font-bold text-encre";

export function Scan() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [q, setQ] = useState("");
  const [choix, setChoix] = useState<Choix | null>(null);
  const [parRecherche, setParRecherche] = useState(false);
  const [prix, setPrix] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [discId, setDiscId] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");
  const [pending, start] = useTransition();

  const { results, loading, error, term } = useTmdbSearch(q);

  /** Choisit un film et une édition, puis va chercher sa fiche TMDB complète (durée, affiche). */
  function choisir(hit: TmdbHit, format: Format, viaRecherche: boolean) {
    setChoix({ hit, format, film: null });
    setParRecherche(viaRecherche);
    setStep(1);
    fetch(`/api/tmdb/film?id=${hit.tmdbId}`).then((r) => (r.ok ? r.json() : null)).then((film: TmdbFilm | null) => {
      if (film) setChoix((c) => (c && c.hit.tmdbId === hit.tmdbId ? { ...c, film } : c));
    });
  }

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3">
        <Link href="/" aria-label="Retour à l'accueil" className="flex size-11 items-center justify-center rounded-full bg-carte"><IconBack /></Link>
        <div className="text-[13px] font-semibold uppercase tracking-[.1em] text-doux">Ajouter un disque</div>
        <div className="w-11" />
      </div>

      {step === 0 && (
        <>
          <Title>Scanne ton disque</Title>
          <div className="mx-5 mt-2 text-base leading-normal text-doux">Place le code-barres du boîtier dans le cadre.</div>
          <div className="relative mx-5 mt-5 h-[300px] overflow-hidden rounded-3xl bg-encre">
            <svg aria-hidden viewBox="0 0 350 300" className="absolute inset-0 h-full w-full" fill="none">
              <path d="M40 90V52Q40 40 52 40H90M260 40H298Q310 40 310 52V90M40 210V248Q40 260 52 260H90M260 260H298Q310 260 310 248V210" stroke="#f3b61f" strokeWidth="5" strokeLinecap="round" />
              <path d="M96 120v60M102 120v60M110 120v60M115 120v60M124 120v60M130 120v60M137 120v60M146 120v60M152 120v60M160 120v60M168 120v60M175 120v60M183 120v60M190 120v60M200 120v60M207 120v60M215 120v60M224 120v60M231 120v60M240 120v60M250 120v60" stroke="#fff" strokeOpacity=".85" strokeWidth="3" />
            </svg>
            <div className="balayage absolute inset-x-6 h-[3px] rounded-sm bg-orange" />
          </div>
          <div className="mx-5 mt-5 flex flex-col gap-2.5">
            <button onClick={() => choisir(SIMULATION, "4K UHD", false)} className={btnOrange}>Simuler un scan</button>
            <button onClick={() => setStep(3)} className={btnGhost}>Le scan ne marche pas ? Cherche le film</button>
          </div>
          <div className="mx-5 mt-4 text-sm leading-normal text-doux">Ton navigateur te demandera l'accès à la caméra. Le scan fonctionne directement dans la page.</div>
        </>
      )}

      {step === 1 && choix && (
        <>
          <Title>Disque reconnu</Title>
          <div className="mx-5 mt-4 flex gap-4 rounded-3xl bg-carte p-[18px]">
            <Poster title={choix.hit.title} accent="O" posterPath={choix.film?.posterPath ?? choix.hit.posterPath} sizes="96px" className="w-24 flex-none self-start rounded-[14px]" />
            <div className="flex min-w-0 flex-col justify-center gap-1.5">
              <span className="self-start rounded-full bg-bleu px-2.5 py-1 text-xs font-bold text-encre">Correspondance trouvée</span>
              <div className="text-xl font-semibold leading-tight">{choix.hit.title}</div>
              <div className="text-sm text-doux">{[choix.hit.year, choix.film?.runtime ? duree(choix.film.runtime) : null, choix.format].filter(Boolean).join(" · ")}</div>
              <div className="text-[13px] text-doux">{parRecherche ? "Trouvé par la recherche" : "Scan simulé"}</div>
            </div>
          </div>
          <div className="mx-5 mt-3 flex flex-col gap-1.5">
            <label htmlFor="prix" className="text-sm text-doux">Prix payé</label>
            <input id="prix" type="text" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="Ex. 28 $" className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white" />
          </div>
          <div className="mx-5 mt-2.5 flex flex-col gap-1.5">
            <label htmlFor="date" className="text-sm text-doux">Date d'achat (aujourd'hui par défaut)</label>
            <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white [color-scheme:dark]" />
          </div>
          <div className="mx-5 mt-5 flex flex-col gap-2.5">
            {erreur && <div role="alert" className="rounded-2xl bg-orange p-3.5 text-[15px] font-semibold text-encre">{erreur}</div>}
            <button disabled={pending} onClick={() => start(async () => {
              const r = await addDisc({ tmdbId: choix.hit.tmdbId, format: choix.format, prix, date });
              if (r.error || !r.id) return setErreur("Impossible d'ajouter ce disque. Réessaie.");
              setErreur(""); setDiscId(r.id); setStep(2);
            })} className={`${btnOrange} disabled:opacity-60`}>{pending ? "Ajout…" : "Ajouter à ma collection"}</button>
            <button onClick={() => setStep(parRecherche ? 3 : 0)} className={btnGhost}>Ce n'est pas le bon film</button>
          </div>
        </>
      )}

      {step === 2 && choix && (
        <>
          <div className="mx-5 mt-6 flex min-h-[300px] flex-col justify-end gap-3 rounded-[28px] bg-orange px-6 py-7 text-encre">
            <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="30" fill="#0c0910" /><path d="M19 33l9 9 17-19" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="font-display text-5xl uppercase leading-none">Ajouté à ta collection</div>
            <div className="text-[17px] font-medium">{choix.hit.title} · {choix.format === "4K UHD" ? "4K" : "Blu-ray"}</div>
          </div>
          <div className="mx-5 mt-4 flex flex-col gap-2.5">
            <Link href={discId ? `/disque/${discId}` : "/"} className="flex min-h-[52px] items-center justify-center rounded-full bg-jaune text-[17px] font-bold text-encre">Voir la fiche</Link>
            <button onClick={() => { setPrix(""); setStep(0); }} className={btnGhost}>Scanner un autre disque</button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <Title>Cherche le film</Title>
          <div className="mx-5 mt-2 text-base leading-normal text-doux">Tape le titre, puis choisis l'édition que tu as achetée.</div>
          <div className="relative mx-5 mt-[18px]">
            <span className="absolute left-4 top-[15px]"><IconSearch /></span>
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Un titre" aria-label="Titre du film" className="h-[52px] w-full rounded-2xl border-2 border-trait bg-carte pr-4 pl-12 text-[17px] text-white" />
          </div>
          <div className="mx-5 mt-3 flex flex-col gap-2.5">
            {results.map((r) => (
              <div key={r.tmdbId} className="flex items-center gap-3.5 rounded-[20px] bg-carte p-3">
                <Poster title={r.title} accent="D" posterPath={r.posterPath} sizes="64px" className="w-16 flex-none rounded-[10px]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div><div className="text-lg font-semibold leading-tight">{r.title}</div><div className="text-sm text-doux">{r.year ?? "Année inconnue"}</div></div>
                  <div className="flex flex-wrap gap-2">
                    {EDITIONS.map((f) => (
                      <button key={f} onClick={() => choisir(r, f, true)} aria-label={`${r.title}, édition ${f}`} className="min-h-11 rounded-full border-0 bg-white px-4 text-sm font-bold text-encre">{f}</button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {loading && <div role="status" className="mx-5 mt-3 text-sm text-doux">Recherche…</div>}
          {error && <div role="alert" className="mx-5 mt-3 rounded-3xl bg-carte p-5 text-base leading-snug">La recherche TMDB ne répond pas. Réessaie dans un instant.</div>}
          {!loading && !error && term.length >= 2 && results.length === 0 && <div className="mx-5 mt-3 rounded-3xl bg-carte p-5 text-base leading-snug">Aucun résultat. Essaie un autre titre.</div>}
          <div className="mx-5 mt-4"><button onClick={() => setStep(0)} className={btnGhost}>Retour au scan</button></div>
        </>
      )}
      <Footer />
    </>
  );
}
