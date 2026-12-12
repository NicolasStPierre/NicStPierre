"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { BarcodeScanner, type ScanError } from "@/components/BarcodeScanner";
import { AjouterFilms } from "@/components/AjouterFilms";
import { FilmsAvant, type FilmChoisi } from "@/components/FilmsAvant";
import { Footer } from "@/components/Footer";
import { IconBack, IconSearch } from "@/components/Icons";
import { Poster } from "@/components/Poster";
import { Title } from "@/components/Ui";
import { useTmdbSearch } from "@/components/useTmdbSearch";
import { addDisc } from "@/lib/actions";
import { aujourdhui, duree } from "@/lib/format";
import type { TmdbFilm, TmdbHit } from "@/lib/tmdb-types";
import type { Format } from "@/lib/types";

const EDITIONS: Format[] = ["4K UHD", "Blu-ray", "DVD"];
const btnGhost = "flex min-h-[52px] w-full items-center justify-center rounded-full border-2 border-trait bg-transparent text-base font-semibold text-white";
const btnOrange = "flex min-h-[52px] w-full items-center justify-center rounded-full border-0 bg-orange text-[17px] font-bold text-encre";

type Etape = "scan" | "recherche-code" | "probleme" | "reco" | "fait" | "recherche";
interface Choix { hit: TmdbHit; format: Format; film: TmdbFilm | null }
interface Probleme { titre: string; texte: string; discId?: string }
interface ReponseScan {
  already?: { id: string; title: string }; found?: boolean; dvd?: boolean; upcTitle?: string; cleaned?: string;
  format?: Format | null; candidates?: TmdbHit[]; error?: string;
}

const MESSAGES_CAMERA: Record<ScanError, string> = {
  refusee: "L'accès à la caméra est refusé. Autorise-le dans les réglages du navigateur, ou cherche le film par son titre.",
  aucune: "Aucune caméra n'a été trouvée sur cet appareil. Cherche le film par son titre.",
  autre: "La caméra ne démarre pas. Cherche le film par son titre.",
};

export function Scan() {
  const [etape, setEtape] = useState<Etape>("scan");
  const [q, setQ] = useState("");
  const [code, setCode] = useState<string | null>(null); // code-barres scanné, enregistré avec le disque
  const [choix, setChoix] = useState<Choix | null>(null);
  const [probleme, setProbleme] = useState<Probleme | null>(null);
  const [camera, setCamera] = useState<ScanError | null>(null);
  const [parRecherche, setParRecherche] = useState(false);
  const [prix, setPrix] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [discId, setDiscId] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");
  const [extras, setExtras] = useState<FilmChoisi[]>([]); // autres films du disque (compilation)
  const [pending, start] = useTransition();
  const { results, loading, error, term } = useTmdbSearch(q);

  /** Choisit un film et une édition, puis va chercher sa fiche TMDB complète (durée, affiche). */
  function choisir(hit: TmdbHit, format: Format, viaRecherche: boolean) {
    setChoix({ hit, format, film: null });
    setParRecherche(viaRecherche);
    setErreur("");
    setEtape("reco");
    fetch(`/api/tmdb/film?id=${hit.tmdbId}`).then((r) => (r.ok ? r.json() : null)).then((film: TmdbFilm | null) => {
      if (film) setChoix((c) => (c && c.hit.tmdbId === hit.tmdbId ? { ...c, film } : c));
    });
  }

  function versRecherche(texte: string) {
    setQ(texte);
    setEtape("recherche");
  }

  async function onDetect(c: string) {
    setCode(c);
    setEtape("recherche-code");
    try {
      const res = await fetch(`/api/scan?code=${c}`);
      const d = (await res.json()) as ReponseScan;
      if (d.already) return setProbleme({ titre: "Déjà dans ta collection", texte: `${d.already.title} est déjà sur ton étagère (code ${c}).`, discId: d.already.id }), setEtape("probleme");
      if (d.error === "limite") return setProbleme({ titre: "Limite atteinte", texte: "UPCitemdb a atteint sa limite du jour. Cherche le film par son titre." }), setEtape("probleme");
      if (d.error || !res.ok) return setProbleme({ titre: "Recherche impossible", texte: "Le code-barres n'a pas pu être vérifié. Réessaie, ou cherche le film par son titre." }), setEtape("probleme");
      if (d.found && d.candidates?.length) return choisir(d.candidates[0], d.format ?? "4K UHD", false), setQ(d.cleaned ?? "");
      setProbleme({ titre: "Disque non reconnu", texte: d.found ? `« ${d.upcTitle} » n'a pas de correspondance sur TMDB.` : `Le code ${c} est inconnu. Cherche le film par son titre.` });
      setQ(d.cleaned ?? "");
      setEtape("probleme");
    } catch {
      setProbleme({ titre: "Recherche impossible", texte: "Pas de connexion. Réessaie, ou cherche le film par son titre." });
      setEtape("probleme");
    }
  }

  function recommencer() {
    setExtras([]); setCode(null); setProbleme(null); setCamera(null); setPrix(""); setEtape("scan");
  }

  return (
    <>
      <div className="flex items-center justify-between px-5 lg:px-0 py-3">
        <Link href="/" aria-label="Retour à l'accueil" className="flex size-11 items-center justify-center rounded-full bg-carte"><IconBack /></Link>
        <div className="text-[13px] font-semibold uppercase tracking-[.1em] text-doux">Ajouter un disque</div>
        <div className="w-11" />
      </div>

      {etape === "scan" && (
        <>
          <Title>Scanne ton disque</Title>
          <div className="mx-5 lg:mx-0 mt-2 text-base leading-normal text-doux">Place le code-barres du boîtier dans le cadre.</div>
          {camera ? (
            <div role="alert" className="mx-5 lg:mx-0 mt-5 rounded-3xl bg-carte p-5 text-base leading-snug">{MESSAGES_CAMERA[camera]}</div>
          ) : (
            <BarcodeScanner onDetect={onDetect} onError={setCamera} />
          )}
          <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-2.5">
            <button onClick={() => versRecherche("")} className={camera ? btnOrange : btnGhost}>Le scan ne marche pas ? Cherche le film</button>
            {camera && <button onClick={() => setCamera(null)} className={btnGhost}>Réessayer la caméra</button>}
          </div>
          <div className="mx-5 lg:mx-0 mt-4 text-sm leading-normal text-doux">Ton navigateur te demandera l'accès à la caméra. Le scan fonctionne directement dans la page.</div>
        </>
      )}

      {etape === "recherche-code" && (
        <>
          <Title>Code lu</Title>
          <div role="status" className="mx-5 lg:mx-0 mt-4 rounded-3xl bg-carte p-5">
            <div className="text-lg font-semibold">Je cherche ce disque…</div>
            <div className="mt-1 text-sm text-doux">Code {code}</div>
          </div>
        </>
      )}

      {etape === "probleme" && probleme && (
        <>
          <Title>{probleme.titre}</Title>
          <div role="alert" className="mx-5 lg:mx-0 mt-4 rounded-3xl bg-carte p-5 text-base leading-snug text-clair">{probleme.texte}</div>
          <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-2.5">
            {probleme.discId ? (
              <Link href={`/disque/${probleme.discId}`} className="flex min-h-[52px] items-center justify-center rounded-full bg-jaune text-[17px] font-bold text-encre">Voir la fiche</Link>
            ) : (
              <button onClick={() => versRecherche(q)} className={btnOrange}>Cherche le film</button>
            )}
            <button onClick={recommencer} className={btnGhost}>Scanner un autre disque</button>
          </div>
          {extras.length > 0 && <div className="mx-5 lg:mx-0 mt-4 rounded-3xl bg-carte p-5 text-base leading-snug"><div className="font-semibold">Aussi sur ce disque</div><div className="mt-1 text-clair">{extras.map((f) => f.title).join(" · ")}</div></div>}
          {discId && <div className="mx-5 lg:mx-0 mt-4"><AjouterFilms discId={discId} existants={[]} /></div>}
        </>
      )}

      {etape === "reco" && choix && (
        <>
          <Title>Disque reconnu</Title>
          <div className="mx-5 lg:mx-0 mt-4 flex gap-4 rounded-3xl bg-carte p-[18px]">
            <Poster title={choix.hit.title} accent="O" posterPath={choix.film?.posterPath ?? choix.hit.posterPath} sizes="96px" className="w-24 flex-none self-start rounded-[14px]" />
            <div className="flex min-w-0 flex-col justify-center gap-1.5">
              <span className="self-start rounded-full bg-bleu px-2.5 py-1 text-xs font-bold text-encre">Correspondance trouvée</span>
              <div className="text-xl font-semibold leading-tight">{choix.hit.title}</div>
              <div className="text-sm text-doux">{[choix.hit.year, choix.film?.runtime ? duree(choix.film.runtime) : null].filter(Boolean).join(" · ")}</div>
              <div className="text-[13px] text-doux">{parRecherche || !code ? "Trouvé par la recherche" : `Code ${code}`}</div>
            </div>
          </div>
          <div role="group" aria-label="Édition" className="mx-5 lg:mx-0 mt-3 flex gap-2">
            {EDITIONS.map((f) => (
              <button key={f} aria-pressed={choix.format === f} onClick={() => setChoix({ ...choix, format: f })} className={`min-h-12 flex-1 rounded-[14px] border-0 text-[15px] font-semibold ${choix.format === f ? "bg-white text-encre" : "bg-carte text-white"}`}>{f}</button>
            ))}
          </div>
          <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-1.5">
            <label htmlFor="prix" className="text-sm text-doux">Prix payé</label>
            <input id="prix" type="text" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="Ex. 28 $" className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white" />
          </div>
          <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-1.5">
            <label htmlFor="date" className="text-sm text-doux">Date d'achat (aujourd'hui par défaut)</label>
            <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white [color-scheme:dark]" />
          </div>
          <div className="mx-5 lg:mx-0 mt-4"><FilmsAvant films={extras} onChange={setExtras} principal={choix.hit.tmdbId} /></div>
          <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-2.5">
            {erreur && <div role="alert" className="rounded-2xl bg-orange p-3.5 text-[15px] font-semibold text-encre">{erreur}</div>}
            <button
              disabled={pending}
              onClick={() => start(async () => {
                const r = await addDisc({ tmdbId: choix.hit.tmdbId, format: choix.format, barcode: code, prix, date, extras: extras.map((f) => f.tmdbId) });
                if (r.error || !r.id) return setErreur(r.error ?? "Impossible d'ajouter ce disque. Réessaie.");
                setErreur(""); setDiscId(r.id); setEtape("fait");
              })}
              className={`${btnOrange} disabled:opacity-60`}
            >
              {pending ? "Ajout…" : "Ajouter à ma collection"}
            </button>
            <button onClick={() => versRecherche(q || choix.hit.title)} className={btnGhost}>Ce n'est pas le bon film</button>
          </div>
        </>
      )}

      {etape === "fait" && choix && (
        <>
          <div className="mx-5 lg:mx-0 mt-6 flex min-h-[300px] flex-col justify-end gap-3 rounded-[28px] bg-orange px-6 py-7 text-encre">
            <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="30" fill="#0c0910" /><path d="M19 33l9 9 17-19" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="font-display text-5xl uppercase leading-none">Ajouté à ta collection</div>
            <div className="text-[17px] font-medium">{choix.hit.title} · {choix.format === "4K UHD" ? "4K" : choix.format}</div>
          </div>
          <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-2.5">
            <Link href={discId ? `/disque/${discId}` : "/"} className="flex min-h-[52px] items-center justify-center rounded-full bg-jaune text-[17px] font-bold text-encre">Voir la fiche</Link>
            <button onClick={recommencer} className={btnGhost}>Scanner un autre disque</button>
          </div>
        </>
      )}

      {etape === "recherche" && (
        <>
          <Title>Cherche le film</Title>
          <div className="mx-5 lg:mx-0 mt-2 text-base leading-normal text-doux">Tape le titre, puis choisis l'édition que tu as achetée.</div>
          <div className="relative mx-5 lg:mx-0 mt-[18px]">
            <span className="absolute left-4 top-[15px]"><IconSearch /></span>
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Un titre" aria-label="Titre du film" className="h-[52px] w-full rounded-2xl border-2 border-trait bg-carte pr-4 pl-12 text-[17px] text-white" />
          </div>
          <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-2.5">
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
          {loading && <div role="status" className="mx-5 lg:mx-0 mt-3 text-sm text-doux">Recherche…</div>}
          {error && <div role="alert" className="mx-5 lg:mx-0 mt-3 rounded-3xl bg-carte p-5 text-base leading-snug">La recherche TMDB ne répond pas. Réessaie dans un instant.</div>}
          {!loading && !error && term.length >= 2 && results.length === 0 && <div className="mx-5 lg:mx-0 mt-3 rounded-3xl bg-carte p-5 text-base leading-snug">Aucun résultat. Essaie un autre titre.</div>}
          <div className="mx-5 lg:mx-0 mt-4"><button onClick={recommencer} className={btnGhost}>Retour au scan</button></div>
        </>
      )}
      <Footer />
    </>
  );
}
