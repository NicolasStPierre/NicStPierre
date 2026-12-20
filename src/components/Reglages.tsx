"use client";
import { useRef, useState, useTransition } from "react";
import { Poster } from "@/components/Poster";
import { commitDeadMedia, importLetterboxdBatch, proposerDeadMediaAction, recalculerTout, saveSettings, syncNow } from "@/lib/actions";
import { parseDeadMedia } from "@/lib/deadmedia";
import { detectExport, parseExport, type LbEntry } from "@/lib/letterboxd";
import type { Proposition } from "@/lib/import-core";
import type { Settings } from "@/lib/types";

const carte = "mx-5 lg:mx-0 mt-4 flex flex-col gap-3 rounded-3xl bg-carte p-5";
const champ = "h-[52px] rounded-[14px] border-2 border-trait bg-fond px-3.5 text-[17px] text-white";
const btn = "min-h-[52px] rounded-full border-0 bg-orange px-5 text-base font-bold text-encre disabled:opacity-60";
const btnGris = "min-h-12 rounded-full border-2 border-trait bg-transparent px-5 text-base font-semibold text-white disabled:opacity-60";

/** Exécute une liste de lots avec 3 requêtes en parallèle et appelle onLot à chaque lot terminé. */
async function enLots<T, R>(items: T[], taille: number, fn: (lot: T[]) => Promise<R>, onLot: (r: R, faits: number) => void) {
  const lots: T[][] = [];
  for (let i = 0; i < items.length; i += taille) lots.push(items.slice(i, i + taille));
  let suivant = 0, faits = 0;
  await Promise.all(Array.from({ length: Math.min(3, lots.length) }, async () => {
    while (suivant < lots.length) { const lot = lots[suivant++]; const r = await fn(lot); faits += lot.length; onLot(r, faits); }
  }));
}

export function Reglages({ settings }: { settings: Settings }) {
  return (
    <>
      <Compte settings={settings} />
      <Letterboxd />
      <DeadMedia />
    </>
  );
}

function Compte({ settings }: { settings: Settings }) {
  const [rss, setRss] = useState(settings.letterboxdRssUrl ?? "");
  const [netflix, setNetflix] = useState(String(settings.netflixMonthly));
  const [revente, setRevente] = useState(String(settings.resalePct));
  const [vues, setVues] = useState(String(settings.viewsFactor));
  const [lecteur, setLecteur] = useState(String(settings.playerPrice));
  const [dureeLecteur, setDureeLecteur] = useState(String(settings.playerMonths));
  const [msg, setMsg] = useState("");
  const [sync, setSync] = useState("");
  const [calc, setCalc] = useState("");
  const [pending, start] = useTransition();
  const num = (s: string) => Number(s.replace(",", ".").replace(/[^\d.]/g, ""));

  return (
    <section className={carte} aria-labelledby="h-compte">
      <h2 id="h-compte" className="m-0 text-lg font-semibold">Netflix et Letterboxd</h2>
      <label htmlFor="rss" className="text-sm text-doux">Flux RSS Letterboxd</label>
      <input id="rss" type="url" value={rss} onChange={(e) => setRss(e.target.value)} placeholder="https://letterboxd.com/ton-nom/rss/" className={champ} />
      <label htmlFor="netflix" className="text-sm text-doux">Coût mensuel de Netflix ($)</label>
      <input id="netflix" inputMode="decimal" value={netflix} onChange={(e) => setNetflix(e.target.value)} className={champ} />
      <hr className="w-full border-trait" />
      <div className="text-sm leading-snug text-doux">Hypothèses pour « Ce que ça te coûte » (page Stats).</div>
      <label htmlFor="revente" className="text-sm text-doux">Valeur de revente d'un disque (% du prix payé)</label>
      <input id="revente" inputMode="decimal" value={revente} onChange={(e) => setRevente(e.target.value)} className={champ} />
      <label htmlFor="vues" className="text-sm text-doux">Facteur de revoyures sur la vie d'un disque (1 = l'estimation telle quelle, 2 = deux fois plus de visionnements)</label>
      <input id="vues" inputMode="decimal" value={vues} onChange={(e) => setVues(e.target.value)} className={champ} />
      <label htmlFor="lecteur" className="text-sm text-doux">Prix de ton lecteur Blu-ray / 4K ($, 0 si tu l'avais déjà)</label>
      <input id="lecteur" inputMode="decimal" value={lecteur} onChange={(e) => setLecteur(e.target.value)} className={champ} />
      <label htmlFor="dureeLecteur" className="text-sm text-doux">Durée de vie du lecteur (mois)</label>
      <input id="dureeLecteur" inputMode="numeric" value={dureeLecteur} onChange={(e) => setDureeLecteur(e.target.value)} className={champ} />
      <button disabled={pending} className={btn} onClick={() => start(async () => { const r = await saveSettings({ rssUrl: rss, gaston: settings.gastonMonthly, netflix: num(netflix), resalePct: num(revente), viewsFactor: num(vues), playerPrice: num(lecteur), playerMonths: Math.round(num(dureeLecteur)) }); setMsg(r.error ?? "Enregistré."); })}>Enregistrer</button>
      {msg && <div role="status" className="text-sm text-clair">{msg}</div>}
      <hr className="w-full border-trait" />
      <div className="text-sm leading-snug text-doux">La synchronisation tourne toute seule toutes les heures, et à chaque ouverture de l'app (au plus une fois toutes les 10 minutes). Tu peux aussi la lancer maintenant.</div>
      <button disabled={pending} className={btnGris} onClick={() => start(async () => {
        setSync("Synchronisation…");
        const r = await syncNow();
        setSync(r.error ?? `${r.resume!.entrees} entrées lues : ${r.resume!.ajoutees} ajoutées, ${r.resume!.nouveauxFilms} nouveaux films${r.resume!.restantes ? `, ${r.resume!.restantes} restantes (relance)` : ""}.`);
      })}>Synchroniser Letterboxd maintenant</button>
      {sync && <div role="status" className="text-sm text-clair">{sync}</div>}
      <div className="text-sm leading-snug text-doux">Après un import, recalcule les goûts, la rejouabilité et l'indice d'achat de ta wishlist.</div>
      <button disabled={pending} className={btnGris} onClick={() => start(async () => {
        setCalc("Calcul…");
        const r = await recalculerTout();
        setCalc(r.error ?? `${r.maj ?? 0} film${(r.maj ?? 0) > 1 ? "s" : ""} de la wishlist recalculé${(r.maj ?? 0) > 1 ? "s" : ""}.`);
      })}>Recalculer la wishlist</button>
      {calc && <div role="status" className="text-sm text-clair">{calc}</div>}
    </section>
  );
}

function Letterboxd() {
  const [etat, setEtat] = useState("");
  const [rapport, setRapport] = useState<string[]>([]);
  const [occupe, setOccupe] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function lancer(files: FileList | null) {
    if (!files?.length) return;
    setOccupe(true); setRapport([]);
    const tous: LbEntry[] = [];
    const rang = { diary: 0, ratings: 1, watched: 2 };
    const parType: { t: "diary" | "ratings" | "watched"; e: LbEntry[] }[] = [];
    for (const f of Array.from(files)) {
      const texte = await f.text();
      const t = detectExport(texte);
      if (!t) { setRapport((r) => [...r, `${f.name} : fichier non reconnu (attendu : diary.csv, ratings.csv ou watched.csv).`]); continue; }
      parType.push({ t, e: parseExport(t, texte) });
    }
    parType.sort((a, b) => rang[a.t] - rang[b.t]).forEach((p) => tous.push(...p.e)); // journal d'abord, puis notes, puis « vus »
    if (!tous.length) { setOccupe(false); setEtat(""); return; }
    let ajoutees = 0, doublons = 0; const manquants: string[] = [];
    // les entrées d'un même type sont indépendantes ; on garde l'ordre entre types en les traitant type par type
    for (const p of parType) {
      await enLots(p.e, 6, (lot) => importLetterboxdBatch(lot), (r, faits) => {
        ajoutees += r.ajoutees; doublons += r.doublons; manquants.push(...r.introuvables);
        setEtat(`${p.t}.csv : ${faits} / ${p.e.length}`);
      });
    }
    setEtat(`Terminé : ${ajoutees} entrées ajoutées, ${doublons} déjà connues, ${manquants.length} introuvables.`);
    if (manquants.length) setRapport((r) => [...r, `Introuvables sur TMDB : ${manquants.slice(0, 40).join(" ; ")}${manquants.length > 40 ? " …" : ""}`]);
    setOccupe(false);
    if (input.current) input.current.value = "";
  }

  return (
    <section className={carte} aria-labelledby="h-lb">
      <h2 id="h-lb" className="m-0 text-lg font-semibold">Importer l'export Letterboxd</h2>
      <div className="text-sm leading-snug text-doux">Choisis <b>diary.csv</b>, <b>ratings.csv</b> et <b>watched.csv</b> (Letterboxd, Réglages, Données, Exporter). Les doublons sont ignorés.</div>
      <input ref={input} type="file" accept=".csv,text/csv" multiple disabled={occupe} onChange={(e) => lancer(e.target.files)} aria-label="Fichiers d'export Letterboxd" className="text-sm text-doux file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-white file:px-4 file:font-semibold file:text-encre" />
      {etat && <div role="status" className="text-sm text-clair">{etat}</div>}
      {rapport.map((r) => <div key={r} role="alert" className="text-sm leading-snug text-doux">{r}</div>)}
    </section>
  );
}

type Choix = Record<number, number | null>; // index de ligne → tmdbId choisi (null = ignorer)

function DeadMedia() {
  const [props, setProps] = useState<Proposition[] | null>(null);
  const [choix, setChoix] = useState<Choix>({});
  const [etat, setEtat] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [infoIgnores, setInfoIgnores] = useState("");

  async function lire(file: File | undefined) {
    if (!file) return;
    setOccupe(true); setProps(null); setEtat("Lecture du fichier…");
    const { rows, ignores } = parseDeadMedia(await file.text());
    setInfoIgnores(`${rows.length} disques Blu-ray et 4K retenus. Ignorés : ${ignores.dvd} DVD${ignores.tv ? `, ${ignores.tv} séries` : ""}.`);
    if (!rows.length) { setEtat("Aucun Blu-ray ni 4K UHD dans ce fichier."); setOccupe(false); return; }
    const toutes: Proposition[] = [];
    await enLots(rows, 4, (lot) => proposerDeadMediaAction(lot), (r, faits) => { toutes.push(...r); setEtat(`Recherche TMDB : ${faits} / ${rows.length}`); });
    const ordre = new Map(rows.map((r, i) => [r, i]));
    toutes.sort((a, b) => (ordre.get(a.row) ?? 0) - (ordre.get(b.row) ?? 0));
    setProps(toutes);
    setChoix(Object.fromEntries(toutes.map((p, i) => [i, p.confiance === "none" ? null : p.hit?.tmdbId ?? null])));
    setEtat("");
    setOccupe(false);
  }

  async function importer() {
    if (!props) return;
    setOccupe(true);
    const items = props.flatMap((p, i) => (choix[i] ? [{ tmdbId: choix[i]!, format: p.row.format, upc: p.row.upc, price: p.row.price, addedOn: p.row.addedOn, steelbook: p.row.steelbook, edition: p.row.edition, region: p.row.region }] : []));
    let a = 0, d = 0, e = 0;
    await enLots(items, 5, (lot) => commitDeadMedia(lot), (r, faits) => { a += r.ajoutes; d += r.doublons; e += r.echecs; setEtat(`Import : ${faits} / ${items.length}`); });
    setEtat(`Terminé : ${a} disques ajoutés, ${d} déjà présents${e ? `, ${e} en échec` : ""}.`);
    setProps(null);
    setOccupe(false);
  }

  const aVerifier = props?.map((p, i) => ({ p, i })).filter(({ p }) => p.confiance !== "sure") ?? [];
  const surs = props?.map((p, i) => ({ p, i })).filter(({ p }) => p.confiance === "sure") ?? [];
  const nbImport = Object.values(choix).filter(Boolean).length;

  return (
    <section className={carte} aria-labelledby="h-dm">
      <h2 id="h-dm" className="m-0 text-lg font-semibold">Importer ta collection Dead Media</h2>
      <div className="text-sm leading-snug text-doux">Choisis le fichier CSV exporté de Dead Media. Seuls les Blu-ray et les 4K UHD sont gardés. Tu vérifies les correspondances avant que quoi que ce soit soit écrit.</div>
      <input type="file" accept=".csv,text/csv" disabled={occupe} onChange={(e) => lire(e.target.files?.[0])} aria-label="Export Dead Media" className="text-sm text-doux file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-white file:px-4 file:font-semibold file:text-encre" />
      {infoIgnores && <div className="text-sm text-clair">{infoIgnores}</div>}
      {etat && <div role="status" className="text-sm text-clair">{etat}</div>}

      {props && (
        <>
          {aVerifier.length > 0 && <h3 className="m-0 mt-2 text-base font-semibold">À vérifier ({aVerifier.length})</h3>}
          {aVerifier.map(({ p, i }) => <Ligne key={i} p={p} choisi={choix[i]} onChoix={(id) => setChoix({ ...choix, [i]: id })} verifier />)}
          {surs.length > 0 && <h3 className="m-0 mt-2 text-base font-semibold">Correspondances sûres ({surs.length})</h3>}
          {surs.map(({ p, i }) => <Ligne key={i} p={p} choisi={choix[i]} onChoix={(id) => setChoix({ ...choix, [i]: id })} />)}
          <button disabled={occupe || !nbImport} onClick={importer} className={btn}>Importer {nbImport} disques</button>
        </>
      )}
    </section>
  );
}

function Ligne({ p, choisi, onChoix, verifier }: { p: Proposition; choisi: number | null | undefined; onChoix: (id: number | null) => void; verifier?: boolean }) {
  const sel = p.candidats.find((c) => c.tmdbId === choisi) ?? null;
  return (
    <div className={`flex gap-3 rounded-2xl p-3 ${verifier ? "border-2 border-jaune" : "bg-fond"}`}>
      <Poster title={sel?.title ?? p.row.title} accent="D" posterPath={sel?.posterPath} sizes="56px" className="w-14 flex-none rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="text-[13px] text-doux">Dead Media : {p.row.title}{p.row.year ? ` (${p.row.year})` : ""} · {p.row.format}</div>
        <div className="text-base font-semibold leading-tight">{sel ? `${sel.title}${sel.year ? ` (${sel.year})` : ""}` : "Ignoré"}</div>
        {verifier && (
          <div className="flex flex-wrap gap-2">
            {p.candidats.map((c) => (
              <button key={c.tmdbId} aria-pressed={choisi === c.tmdbId} onClick={() => onChoix(c.tmdbId)} className={`min-h-11 rounded-full border-0 px-3 text-sm font-semibold ${choisi === c.tmdbId ? "bg-white text-encre" : "bg-carte text-white"}`}>{c.title}{c.year ? ` · ${c.year}` : ""}</button>
            ))}
            <button aria-pressed={choisi === null} onClick={() => onChoix(null)} className={`min-h-11 rounded-full border-0 px-3 text-sm font-semibold ${choisi === null ? "bg-white text-encre" : "bg-carte text-white"}`}>Ignorer</button>
          </div>
        )}
      </div>
    </div>
  );
}
