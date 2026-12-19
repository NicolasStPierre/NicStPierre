import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Poster } from "@/components/Poster";
import { RatioEditor } from "@/components/RatioEditor";
import { look } from "@/lib/accent";
import { dateFr, dollars, nombre } from "@/lib/format";
import { niveau as niveauDe, type LignePoints } from "@/lib/jeu";
import type { Accent, Disc } from "@/lib/types";

const TMDB = "https://image.tmdb.org/t/p";

/* ─────────── En-tête : une affiche sur mobile, le 16:9 sur ordinateur ─────────── */

/** Affiche verticale pleine largeur (mobile). Aucun titre écrit : l'affiche le porte déjà. */
export function AffichePleine({ titre, accent, posterPath }: { titre: string; accent: Accent; posterPath?: string | null }) {
  return <Poster title={titre} accent={accent} posterPath={posterPath} sizes="(max-width: 1000px) 100vw, 1px" className="w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />;
}

/** Image 16:9 (ordinateur) avec le logo du titre en bas à gauche. Sans logo : le titre en Anton. Sans image : un aplat d'accent. */
export function Hero16x9({ titre, accent, backdropPath, logoPath, texte }: { titre: string; accent: Accent; backdropPath?: string | null; logoPath?: string | null; texte?: boolean }) {
  const l = look(accent);
  const logo = logoPath && !texte;
  return (
    <div className="relative aspect-video overflow-hidden rounded-[20px] bg-encre" style={backdropPath ? undefined : { background: l.a, color: l.fg }}>
      {backdropPath && <Image src={`${TMDB}/w1280${backdropPath}`} alt="" fill sizes="(min-width: 1280px) 760px, 60vw" className="object-cover" />}
      {logo ? (
        <div className="absolute bottom-[7%] left-[5%] h-[38%] w-[40%]">
          <Image src={`${TMDB}/${logoPath.endsWith(".svg") ? "original" : "w500"}${logoPath}`} alt={titre} fill sizes="320px" className="object-contain object-left-bottom drop-shadow-[0_2px_8px_rgba(12,9,16,.75)]" />
        </div>
      ) : (
        <div className={`absolute bottom-[7%] left-[5%] right-[5%] line-clamp-2 font-display text-5xl uppercase leading-none ${backdropPath ? "text-white drop-shadow-[0_2px_8px_rgba(12,9,16,.75)]" : ""}`}>{titre}</div>
      )}
    </div>
  );
}

/** Puce de genre. */
export const Genre = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full border-2 border-trait px-3 py-[5px] text-[13px] font-semibold">{children}</span>
);
/** État du film : orange = à voir, blanc = vu, jaune = collection / wishlist. */
export const Etat = ({ children, ton = "orange" }: { children: ReactNode; ton?: "orange" | "blanc" | "jaune" }) => (
  <span className={`inline-flex min-h-9 items-center rounded-full px-4 text-[15px] font-bold text-encre ${ton === "orange" ? "bg-orange" : ton === "jaune" ? "bg-jaune" : "bg-white"}`}>{children}</span>
);

/**
 * Tête de fiche, un seul DOM pour les deux tailles.
 * Mobile : affiche, infos dessous, carte latérale, puis le reste. Ordinateur : 16:9 + carte latérale à droite, infos en rangée, puis le reste.
 */
export function FicheTete({ titre, poster, hero, meta, puces, lateral, lateralBureauSeulement, children }: {
  titre: string; poster: ReactNode; hero: ReactNode; meta: string; puces: ReactNode;
  lateral?: ReactNode; lateralBureauSeulement?: boolean; children: ReactNode;
}) {
  return (
    <div className="flex flex-col lg:mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <h1 className="sr-only">{titre}</h1>
      <div className="mx-5 mt-1 lg:hidden">{poster}</div>
      <div className="hidden lg:col-start-1 lg:row-start-1 lg:block lg:self-start">{hero}</div>
      <div className="mx-5 mt-4 flex flex-col items-center gap-3 text-center lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-5 lg:flex-row lg:justify-between lg:gap-8 lg:text-left">
        <div className="text-[15px] font-semibold leading-snug text-clair lg:text-[19px]">{meta}</div>
        <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end">{puces}</div>
      </div>
      {lateral && <div className={`mx-5 mt-6 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:mt-0 lg:flex ${lateralBureauSeulement ? "hidden" : "flex"} [&>*]:w-full`}>{lateral}</div>}
      <div className="mx-5 lg:col-span-2 lg:col-start-1 lg:row-start-3 lg:mx-0">{children}</div>
    </div>
  );
}

/** Titre de section + contenu. */
export function Section({ titre, petit, children, className = "" }: { titre?: string; petit?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-[30px] ${className}`}>
      {titre && <h2 className="m-0 mb-3 text-xl font-semibold">{titre}{petit && <small className="ml-2 text-sm font-medium text-doux">{petit}</small>}</h2>}
      {children}
    </section>
  );
}

/** Colonnes de l'ordinateur : une seule colonne sur mobile (les sections se suivent), N colonnes en haut de l'écran. */
export const Colonnes = ({ n, children }: { n: 2 | 3; children: ReactNode }) => (
  <div className={`flex flex-col lg:mt-6 lg:grid lg:items-start lg:gap-6 ${n === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>{children}</div>
);
export const Colonne = ({ children }: { children: ReactNode }) => (
  <div className="contents lg:block lg:[&>section:first-child]:mt-0">{children}</div>
);

/* ─────────── Texte ─────────── */

export function Synopsis({ titre = "Synopsis", texte, carte, className }: { titre?: string; texte?: string | null; carte?: boolean; className?: string }) {
  const t = texte ?? "Le synopsis arrivera avec les données TMDB.";
  if (carte) {
    return (
      <div className="flex flex-col gap-2 rounded-3xl bg-carte p-5">
        <h2 className="m-0 text-xl font-semibold">{titre}</h2>
        <p className="m-0 text-base leading-normal text-clair">{t}</p>
      </div>
    );
  }
  return <Section titre={titre} className={className}><p className="m-0 text-base leading-normal text-clair">{t}</p></Section>;
}

/* ─────────── Carte des points (orange) ─────────── */

const restantTxt = (n: number) => (n <= 0 ? "dernier jour" : `encore ${n} jour${n > 1 ? "s" : ""}`);

/** Ce que rapporte le film (ou le coffret) ce soir : un grand nombre, le détail, puis où ça te mène dans les niveaux. */
export function CartePoints({ kicker, total, lignes, actuel, note, explication }: { kicker: string; total: number; lignes: LignePoints[]; actuel: number; note: string; explication?: string }) {
  const n = niveauDe(actuel), apres = niveauDe(actuel + total);
  const cible = n.suivant;
  const pctA = cible ? Math.min(100, (actuel / cible) * 100) : 100;
  const pctG = cible ? Math.min(100 - pctA, (total / cible) * 100) : 0;
  const franchit = apres.n > n.n;
  return (
    <section className="flex flex-col rounded-[28px] bg-orange p-[22px] text-encre">
      <div className="text-[13px] font-bold uppercase tracking-[.1em]">{kicker}</div>
      <div className="mt-1.5 flex items-baseline gap-2"><span className="font-display text-[80px] leading-none">+{total}</span><span className="text-xl font-extrabold uppercase">pts</span></div>
      {lignes.length <= 1 && explication && <p className="m-0 mt-2 text-[15px] leading-snug">{explication}</p>}
      {lignes.length <= 1 && !explication && <p className="m-0 mt-2 text-[15px] leading-snug">Ce que vaut {kicker.toLowerCase().includes("coffret") ? "ce coffret" : "ce film"} dans ta collection, selon tes goûts. Une promo du jour peut l'augmenter.</p>}
      {lignes.length > 1 && (
        <div className="mt-3">
          {lignes.map((l) => (
            <div key={l.libelle} className="flex justify-between gap-3 border-t border-encre/25 py-[9px] text-[15px] leading-snug">
              <span className="font-medium">{l.libelle}{l.restant !== undefined && <small className="block text-[13px] opacity-75">{restantTxt(l.restant)}</small>}</span>
              <b className="whitespace-nowrap font-extrabold">{l.points >= 0 ? "+" : ""}{l.points}</b>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t-2 border-encre py-[9px] text-base font-extrabold"><span>Total</span><span>{total} pts</span></div>
        </div>
      )}
      <div className="mt-3.5 rounded-[18px] bg-encre px-3.5 py-3 text-white lg:mt-auto">
        <div className="flex justify-between gap-2.5 text-[13px] text-doux">
          <span>Niveau {n.n} · <b className="font-bold text-white">{actuel} pts</b></span>
          {cible !== null && <span className="text-right">{n.suivantNom} à {cible}</span>}
        </div>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-md bg-trait" role="img" aria-label={`${actuel} points, ${total} de plus avec ce film`}>
          <i className="block h-2.5 bg-white" style={{ width: `${pctA}%` }} />
          <i className="block h-2.5 bg-orange" style={{ width: `${pctG}%` }} />
        </div>
        <div className="mt-2 text-sm font-semibold">
          {franchit ? <>Tu passerais au niveau {apres.n} : <b>{apres.nom}</b></> : cible !== null ? <>Tu passerais à <b>{actuel + total} pts</b> · il t'en manquera {cible - actuel - total}</> : <>Tu es au dernier niveau.</>}
        </div>
      </div>
      <p className="m-0 mt-3 text-[13px] leading-snug opacity-85">{note}</p>
    </section>
  );
}

/* ─────────── Notes ─────────── */

const votes = (n: number | null) => {
  if (n === null) return "";
  const fr = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
  return n >= 1e6 ? `${fr(n / 1e6)} M notes` : n >= 1000 ? `${fr(n / 1e3)} k notes` : `${n} notes`;
};

function Tuile({ nom, grand, sous, jaune }: { nom: string; grand: string; sous: ReactNode; jaune?: boolean }) {
  return (
    <div className={`min-w-0 rounded-[24px] px-3 py-3.5 ${jaune ? "bg-jaune text-encre" : "bg-carte"}`}>
      <div className={`text-xs font-bold uppercase tracking-[.06em] ${jaune ? "" : "text-doux"}`}>{nom}</div>
      <div className="mt-2 font-display text-[38px] leading-none">{grand}</div>
      <div className={`mt-1 text-[13px] leading-tight ${jaune ? "" : "text-doux"}`}>{sous}</div>
    </div>
  );
}

/** Trois nombres égaux : toi, Letterboxd, TMDB. Les invités ne voient pas « Toi ». */
export function Notes({ toi, lb, tmdb, className }: {
  className?: string;
  toi: { note: number | null; vu: boolean; date: string | null } | null;
  lb: { v: number | null; votes: number | null }; tmdb: { v: number | null; votes: number | null };
}) {
  const tuiles: ReactNode[] = [];
  if (toi) {
    tuiles.push(toi.note !== null
      ? <Tuile key="toi" jaune nom="Toi" grand={nombre(toi.note, 1)} sous={<>sur 5{toi.date && <><br />Vu le {dateFr(toi.date)}</>}</>} />
      : <Tuile key="toi" nom="Toi" grand="—" sous={toi.vu ? "Vu, sans note" : "Pas encore vu"} />);
  }
  if (lb.v !== null) tuiles.push(<Tuile key="lb" nom="Letterboxd" grand={nombre(lb.v, 1)} sous={<>sur 5<br />{votes(lb.votes)}</>} />);
  if (tmdb.v !== null) tuiles.push(<Tuile key="tmdb" nom="TMDB" grand={nombre(tmdb.v, 1)} sous={<>sur 10<br />{votes(tmdb.votes)}</>} />);
  if (!tuiles.length) return null;
  return <Section titre="Les notes" className={className}><div className="grid auto-cols-fr grid-flow-col gap-2.5">{tuiles}</div></Section>;
}

/* ─────────── Rejouabilité ─────────── */

export function Rejouabilite({ ir }: { ir: { IR: number; estimatedWatches: number; breakdown: { A: number; D: number; S: number; C: number } } }) {
  return (
    <Section>
      <div className="rounded-3xl bg-carte p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="m-0 text-xl font-semibold">Rejouabilité</h2>
          <div><span className="font-display text-5xl leading-none">{nombre(ir.IR, 1)}</span><span className="ml-1.5 text-[15px] text-doux">sur 10</span></div>
        </div>
        <p className="m-0 mt-1.5 text-[15px] leading-snug text-clair">À peu près {nombre(ir.estimatedWatches, 1)} visionnements sur la vie du film.</p>
        <div className="mt-4 grid gap-3.5">
          {([["Attachement", ir.breakdown.A], ["Qualité", ir.breakdown.D], ["Facile à partager", ir.breakdown.S], ["Durée", ir.breakdown.C]] as const).map(([k, v]) => (
            <div key={k}>
              <div className="flex justify-between text-[15px]"><span className="text-doux">{k}</span><span className="font-semibold">{nombre(v, 1)}</span></div>
              <div className="mt-1.5 h-1.5 rounded-md bg-trait"><div className="h-1.5 rounded-md bg-orange" style={{ width: `${Math.min(100, v * 10)}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ─────────── Le disque (bleu) ─────────── */

export const LigneDisque = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-t border-encre/20 py-[11px] text-base"><span className="opacity-75">{k}</span><b className="text-right font-bold">{v}</b></div>
);
export const SousTitre = ({ children }: { children: ReactNode }) => (
  <div className="mt-3.5 text-[13px] font-bold uppercase tracking-[.1em] opacity-75">{children}</div>
);
export const FormatDisque = ({ format, chips = [] }: { format: string; chips?: (string | null | undefined)[] }) => (
  <div className="flex flex-wrap items-center gap-2">
    <span className="rounded-[14px] bg-encre px-3.5 py-[7px] font-display text-[28px] leading-none text-white">{format}</span>
    {chips.filter(Boolean).map((c) => <span key={c} className="rounded-full border-2 border-encre px-3 py-[5px] text-sm font-bold">{c}</span>)}
  </div>
);

/** Le disque d'un film ou d'un coffret : format et caractéristiques, puis (pour toi seulement) la copie : date et prix. */
export function CarteDisque({ titre, d, invite, className }: { titre?: string; d: Disc; invite: boolean; className?: string }) {
  return (
    <Section titre={titre ?? (invite ? "Le disque" : "Ton disque")} className={className}>
      <div className="rounded-[28px] bg-bleu p-[22px] text-encre">
        <FormatDisque format={d.format} chips={[d.hdr, d.sound]} />
        <div className="mt-3.5">
          <LigneDisque k="Ratio" v={invite ? (d.ratio || "Non renseigné") : <RatioEditor discId={d.id} ratio={d.ratio} sur="accent" />} />
          <LigneDisque k="Région" v={d.region || "Non renseigné"} />
          <LigneDisque k="Sous-titres" v={d.subs || "Non renseigné"} />
          <LigneDisque k="Bonus" v={d.bonus || "Non renseigné"} />
        </div>
        {!invite && (
          <>
            <SousTitre>Ta copie</SousTitre>
            <div className="mt-1.5">
              <LigneDisque k="Acheté le" v={dateFr(d.purchased)} />
              <LigneDisque k="Prix payé" v={d.priceKnown ? dollars(d.price) : "Non renseigné"} />
            </div>
          </>
        )}
      </div>
    </Section>
  );
}

/** Le film est dans un coffret : une carte compacte qui mène au coffret. */
export function CarteDansCoffret({ discId, format, boxTitle, nbFilms }: { discId: string; format: string; boxTitle: string; nbFilms: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[28px] bg-bleu p-[22px] text-encre">
      <div className="flex min-w-0 flex-col items-start gap-2">
        <span className="rounded-[14px] bg-encre px-3.5 py-[7px] font-display text-[28px] leading-none text-white">{format}</span>
        <div className="text-[15px] font-semibold leading-snug">Dans le coffret {boxTitle} · {nbFilms} films</div>
      </div>
      <Link href={`/disque/${discId}`} className="flex min-h-11 flex-none items-center rounded-full bg-encre px-4 text-sm font-bold text-white">Voir le coffret</Link>
    </div>
  );
}

/* ─────────── Rail d'affiches (coffret) ─────────── */

export interface Affiche { filmId: string; title: string; sous: string; posterPath: string | null; etat: "vu" | "avoir" | null }

/** Les films du disque : défilement sur mobile, grille de 4 sur ordinateur. Chaque affiche mène à la fiche du film. */
export function RailAffiches({ films, accent }: { films: Affiche[]; accent: Accent }) {
  return (
    <div className="defile -mx-5 flex gap-3 overflow-x-auto overflow-y-hidden px-5 pt-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pt-3">
      {films.map((f) => (
        <Link key={f.filmId} href={`/film/${f.filmId}`} className="block w-[132px] flex-none lg:w-auto">
          <div className="relative">
            <Poster title={f.title} accent={accent} posterPath={f.posterPath} sizes="(max-width: 1000px) 132px, 280px" className="w-full rounded-[14px]" />
            {f.etat && <span className={`absolute -right-2.5 -top-3 z-[3] rounded-[10px] px-2.5 py-1 text-xs font-extrabold uppercase tracking-[.04em] text-encre shadow-[0_3px_10px_rgba(12,9,16,.45)] ${f.etat === "vu" ? "bg-white" : "bg-orange"}`}>{f.etat === "vu" ? "Vu" : "À voir"}</span>}
          </div>
          <div className="mt-2.5 text-base font-semibold leading-tight">{f.title}</div>
          <div className="mt-0.5 text-[13px] text-doux">{f.sous}</div>
        </Link>
      ))}
    </div>
  );
}
