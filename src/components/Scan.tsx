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
import { addDisc, addSerie } from "@/lib/actions";
import { aujourdhui, duree } from "@/lib/format";
import type { TmdbFilm, TmdbHit, TmdbSerie } from "@/lib/tmdb-types";
import type { Format } from "@/lib/types";

const EDITIONS: Format[] = ["4K UHD", "Blu-ray", "DVD"];
const btnGhost = "flex min-h-[52px] w-full items-center justify-center rounded-full border-2 border-trait bg-transparent text-base font-semibold text-white";
const btnOrange = "flex min-h-[52px] w-full items-center justify-center rounded-full border-0 bg-orange text-[17px] font-bold text-encre";

type Etape = "scan" | "recherche-code" | "probleme" | "reco" | "serie" | "fait" | "recherche";
interface Choix { hit: TmdbHit; format: Format; film: TmdbFilm | null }
interface ChoixSerie { hit: TmdbHit; format: Format; data: TmdbSerie | null }
interface Probleme { titre: string; texte: string; discId?: string; serie?: boolean }
interface ReponseScan {
  already?: { id: string; title: string; serie?: boolean }; serie?: boolean; found?: boolean; dvd?: boolean; upcTitle?: string; cleaned?: string;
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
  const [kind, setKind] = useState<"films" | "series">("films");
  const [serie, setSerie] = useState<ChoixSerie | null>(null);
  const [saisons, setSaisons] = useState<number[]>([]);
  const [disques, setDisques] = useState("");
  const [fait, setFait] = useState<{ titre: string; href: string } | null>(null);
  const [pending, start] = useTransition();
  const { results, loading, error, term } = useTmdbSearch(q, kind);

  /** Série : va chercher sa fiche TMDB (saisons, épisodes, durées), toutes les saisons cochées au départ. */
  function choisirSerie(hit: TmdbHit, format: Format) {
    setSerie({ hit, format, data: null });
    setSaisons([]); setDisques(""); setErreur("");
    setEtape("serie");
    fetch(`/api/tmdb/serie?id=${hit.tmdbId}`).then((r) => (r.ok ? r.json() : null)).then((data: TmdbSerie | null) => {
      if (!data) return;
      setSerie((c) => (c && c.hit.tmdbId === hit.tmdbId ? { ...c, data } : c));
      setSaisons(data.seasons.map((x) => x.n));
      setDisques(String(Math.max(1, data.seasons.length * 3)));
    });
  }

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
      if (d.already) return setProbleme({ titre: "Déjà dans ta collection", texte: `${d.already.title} est déjà sur ton étagère (code ${c}).`, discId: d.already.id, serie: d.already.serie }), setEtape("probleme");
      if (d.error === "limite") return setProbleme({ titre: "Limite atteinte", texte: "UPCitemdb a atteint sa limite du jour. Cherche le film par son titre." }), setEtape("probleme");
      if (d.error || !res.ok) return setProbleme({ titre: "Recherche impossible", texte: "Le code-barres n'a pas pu être vérifié. Réessaie, ou cherche le film par son titre." }), setEtape("probleme");
      if (d.found && d.serie && d.candidates?.length) return setKind("series"), choisirSerie(d.candidates[0], d.format ?? "Blu-ray"), setQ(d.cleaned ?? "");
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
    setExtras([]); setSerie(null); setFait(null); setDiscId(null); setCode(null); setProbleme(null); setCamera(null); setPrix(""); setEtape("scan");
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
              <Link href={probleme.serie ? `/serie/${probleme.discId}` : `/disque/${probleme.discId}`} className="flex min-h-[52px] items-center justify-center rounded-full bg-jaune text-[17px] font-bold text-encre">Voir la fiche</Link>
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
                setErreur(""); setDiscId(r.id); setFait({ titre: `${choix.hit.title} · ${choix.format === "4K UHD" ? "4K" : choix.format}`, href: `/disque/${r.id}` }); setEtape("fait");
              })}
              className={`${btnOrange} disabled:opacity-60`}
            >
              {pending ? "Ajout…" : "Ajouter à ma collection"}
            </button>
            <button onClick={() => versRecherche(q || choix.hit.title)} className={btnGhost}>Ce n'est pas le bon film</button>
          </div>
        </>
      )}

      {etape === "serie" && serie && (
        <>
          <Title>Coffret de série</Title>
          <div className="mx-5 lg:mx-0 mt-4 flex gap-4 rounded-3xl bg-carte p-[18px]">
            <Poster title={serie.hit.title} accent="B" posterPath={serie.data?.posterPath ?? serie.hit.posterPath} sizes="96px" className="w-24 flex-none self-start rounded-[14px]" />
            <div className="flex min-w-0 flex-col justify-center gap-1.5">
              <span className="self-start rounded-full bg-jaune px-2.5 py-1 text-xs font-bold text-encre">Série</span>
              <div className="text-xl font-semibold leading-tight">{serie.hit.title}</div>
              <div className="text-sm text-doux">{serie.data ? [serie.data.creator, serie.data.firstYear, `${serie.data.seasons.length} saisons`].filter(Boolean).join(" · ") : "Chargement…"}</div>
            </div>
          </div>
          {serie.data && (
            <>
              <div className="mx-5 lg:mx-0 mt-[18px] text-lg font-semibold">Saisons dans ce coffret</div>
              <div role="group" aria-label="Saisons" className="mt-3 flex gap-2.5 overflow-x-auto overflow-y-hidden px-5 lg:flex-wrap lg:px-0 [scrollbar-width:none]">
                {(() => { const tout = serie.data.seasons.every((x) => saisons.includes(x.n)); return (
                  <button aria-pressed={tout} onClick={() => setSaisons(tout ? [] : serie.data!.seasons.map((x) => x.n))} className={`min-h-12 flex-none rounded-full border-2 px-[18px] text-base font-bold ${tout ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>Intégrale</button>
                ); })()}
                {serie.data.seasons.map((x) => (
                  <button key={x.n} aria-pressed={saisons.includes(x.n)} onClick={() => setSaisons((l) => (l.includes(x.n) ? l.filter((n) => n !== x.n) : [...l, x.n].sort((a, b) => a - b)))} className={`min-h-12 min-w-14 flex-none rounded-full border-2 px-[18px] text-base font-bold ${saisons.includes(x.n) ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>{x.n}</button>
                ))}
              </div>
              <div className="mx-5 lg:mx-0 mt-3 text-[15px] leading-snug text-doux">
                {saisons.length === 0 ? "Choisis au moins une saison." : (() => { const l = serie.data.seasons.filter((x) => saisons.includes(x.n)); return `${l.length} saison${l.length > 1 ? "s" : ""} · ${l.reduce((a, x) => a + x.episodes, 0)} épisodes · ${Math.round(l.reduce((a, x) => a + x.minutes, 0) / 60)} h de visionnement`; })()}
              </div>
            </>
          )}
          <div role="group" aria-label="Édition" className="mx-5 lg:mx-0 mt-3 flex gap-2">
            {EDITIONS.map((f) => (
              <button key={f} aria-pressed={serie.format === f} onClick={() => setSerie({ ...serie, format: f })} className={`min-h-12 flex-1 rounded-[14px] border-0 text-[15px] font-semibold ${serie.format === f ? "bg-white text-encre" : "bg-carte text-white"}`}>{f}</button>
            ))}
          </div>
          <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-1.5">
            <label htmlFor="disques" className="text-sm text-doux">Nombre de disques</label>
            <input id="disques" type="text" inputMode="numeric" value={disques} onChange={(e) => setDisques(e.target.value.replace(/\D/g, ""))} className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white" />
          </div>
          <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-1.5">
            <label htmlFor="prixs" className="text-sm text-doux">Prix payé</label>
            <input id="prixs" type="text" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="Ex. 64 $" className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white" />
          </div>
          <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-1.5">
            <label htmlFor="dates" className="text-sm text-doux">Date d'achat (aujourd'hui par défaut)</label>
            <input id="dates" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white [color-scheme:dark]" />
          </div>
          <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-2.5">
            {erreur && <div role="alert" className="rounded-2xl bg-orange p-3.5 text-[15px] font-semibold text-encre">{erreur}</div>}
            <button
              disabled={pending || !serie.data || saisons.length === 0}
              onClick={() => start(async () => {
                const r = await addSerie({ tmdbId: serie.hit.tmdbId, format: serie.format, prix, date, discs: Number(disques) || 1, saisons, barcode: code });
                if (r.error || !r.id) return setErreur(r.error ?? "Impossible d'ajouter cette série. Réessaie.");
                setErreur(""); setFait({ titre: `${serie.hit.title} · ${serie.format === "4K UHD" ? "4K" : serie.format}`, href: `/serie/${r.id}` }); setEtape("fait");
              })}
              className={`${btnOrange} disabled:opacity-60`}
            >
              {pending ? "Ajout…" : "Ajouter à ma collection"}
            </button>
            <button onClick={() => versRecherche(q || serie.hit.title)} className={btnGhost}>Ce n'est pas la bonne série</button>
          </div>
        </>
      )}

      {etape === "fait" && fait && (
        <>
          <div className="mx-5 lg:mx-0 mt-6 flex min-h-[300px] flex-col justify-end gap-3 rounded-[28px] bg-orange px-6 py-7 text-encre">
            <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="30" fill="#0c0910" /><path d="M19 33l9 9 17-19" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="font-display text-5xl uppercase leading-none">Ajouté à ta collection</div>
            <div className="text-[17px] font-medium">{fait.titre}</div>
          </div>
          <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-2.5">
            <Link href={fait.href} className="flex min-h-[52px] items-center justify-center rounded-full bg-jaune text-[17px] font-bold text-encre">Voir la fiche</Link>
            <button onClick={recommencer} className={btnGhost}>Ajouter un autre disque</button>
          </div>
          {discId && !serie && <div className="mx-5 lg:mx-0 mt-4"><AjouterFilms discId={discId} existants={[]} /></div>}
        </>
      )}

      {etape === "recherche" && (
        <>
          <Title>Cherche le titre</Title>
          <div className="mx-5 lg:mx-0 mt-2 text-base leading-normal text-doux">Tape le titre, puis choisis l'édition que tu as achetée.</div>
          <div role="group" aria-label="Type de titre" className="mx-5 lg:mx-0 mt-3 flex gap-2.5">
            {(["films", "series"] as const).map((k) => (
              <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-12 flex-1 rounded-full border-2 text-base font-bold ${kind === k ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>{k === "films" ? "Films" : "Séries"}</button>
            ))}
          </div>
          <div className="relative mx-5 lg:mx-0 mt-[18px]">
            <span className="absolute left-4 top-[15px]"><IconSearch /></span>
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Un titre" aria-label="Titre à chercher" className="h-[52px] w-full rounded-2xl border-2 border-trait bg-carte pr-4 pl-12 text-[17px] text-white" />
          </div>
          <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-2.5">
            {results.map((r) => (
              <div key={r.tmdbId} className="flex items-center gap-3.5 rounded-[20px] bg-carte p-3">
                <Poster title={r.title} accent="D" posterPath={r.posterPath} sizes="64px" className="w-16 flex-none rounded-[10px]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div><div className="text-lg font-semibold leading-tight">{r.title}</div><div className="text-sm text-doux">{r.year ?? "Année inconnue"}</div></div>
                  <div className="flex flex-wrap gap-2">
                    {EDITIONS.map((f) => (
                      <button key={f} onClick={() => (kind === "series" ? choisirSerie(r, f) : choisir(r, f, true))} aria-label={`${r.title}, édition ${f}`} className="min-h-11 rounded-full border-0 bg-white px-4 text-sm font-bold text-encre">{f}</button>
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
