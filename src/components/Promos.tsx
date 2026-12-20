import Image from "next/image";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Backdrop, Poster } from "@/components/Poster";
import type { EtapeSaga, Jeu, Offre, Promo, Teinte } from "@/lib/jeu";
import { multDe } from "@/lib/jeu";
import { Decompte } from "@/components/Decompte";
import { accroche, type Special } from "@/lib/speciaux";
import type { FilmAffiche } from "@/lib/salle";

const TMDB = "https://image.tmdb.org/t/p";
const FOND: Record<Teinte, string> = { O: "bg-orange", Y: "bg-jaune", B: "bg-bleu" };
const PREFEREE_TEINTE: Record<Special["portee"], Teinte> = { evenement: "O", jour: "Y", "3j": "B", "2s": "B", mois: "O" };
const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const dateCourte = (iso: string) => `${Number(iso.slice(8))} ${mois[Number(iso.slice(5, 7)) - 1]}`;
const jourDe = (iso: string) => jours[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const nbJours = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5) + 1;

/* ——— L'étiquette de points : par-dessus l'image, en haut à droite, sans la cacher ——— */
export type Ton = "fond" | "bande" | "neutre";
const TON: Record<Ton, string> = { fond: "bg-orange text-encre", bande: "bg-encre text-white", neutre: "bg-neutre text-white" };
/** À partir de ce rapport (points / ancien prix), la promo est « grosse » : étiquette jaune avec halo. */
const SEUIL_GROSSE_PROMO = 1.75;
const HALO = "shadow-[0_0_0_2px_#0c0910,0_0_12px_1px_rgba(243,182,31,.6)]";
type Niveau = "aucune" | "petite" | "grosse";
function niveau(pts: number, avant?: number): Niveau {
  if (avant === undefined || avant >= pts) return "aucune";
  return pts / avant >= SEUIL_GROSSE_PROMO ? "grosse" : "petite";
}

/** L'ancien prix : une pastille sombre à part, pour que la promo se lise d'un coup d'œil. */
function AncienPrix({ avant, court, taille = "text-[10px] lg:text-[11px]", className = "" }: { avant: number; court?: boolean; taille?: string; className?: string }) {
  return (
    <span aria-hidden className={`flex items-center gap-1 whitespace-nowrap rounded-md bg-encre/90 px-1.5 py-[3px] font-semibold leading-none text-white/70 backdrop-blur-sm ${taille} ${className}`}>
      {court ? "avant" : "au lieu de"} <s className="font-bold text-white decoration-orange decoration-2">{avant}</s>
    </span>
  );
}

/** Sur le panneau orange de la vedette : l'ancien prix, et pour une grosse promo le gain en jaune (pastilles sombres, jamais de plaque de couleur). */
function GainPromo({ pts, avant, grosse, taille, className = "" }: { pts: number; avant: number; grosse: boolean; taille: string; className?: string }) {
  return (
    <span className={`flex items-center gap-1.5 ${className}`}>
      <AncienPrix avant={avant} taille={taille} />
      {grosse && <span aria-hidden className={`rounded-md bg-encre px-1.5 py-1 font-extrabold leading-none text-jaune ${taille}`}>▲ +{pts - avant}</span>}
    </span>
  );
}

export function Prix({ pts, avant, plus, ton, grand, etroit, affiche, dedans }: { pts: number; avant?: number; plus?: boolean; ton: Ton; grand?: boolean; etroit?: boolean; affiche?: boolean; dedans?: boolean }) {
  /* Les grandes tuiles ont un gros chiffre : l'étiquette dépasse moins, sinon elle mord sur la tuile voisine. */
  const place = dedans ? "right-1.5 top-1.5"
    : grand ? `right-[-3px] lg:right-[-4px] ${affiche ? "top-[-12px] lg:top-[-14px]" : "top-[-8px] lg:top-[-10px]"}`
    : `right-[-10px] lg:right-[-12px] ${affiche ? "top-[-16px] lg:top-[-18px]" : "top-[-10px] lg:top-[-12px]"}`;
  const n = niveau(pts, avant);
  /* Sur fond d'image (ton « fond ») la couleur dit l'intérêt de la promo : sombre sans promo, orange si petite, jaune + halo si grosse. */
  const couleur = ton !== "fond" ? TON[ton] : n === "grosse" ? "bg-jaune text-encre" : n === "petite" ? TON.fond : "bg-encre/90 text-white";
  const halo = n === "grosse" && ton === "fond" ? HALO : "shadow-[0_3px_10px_rgba(12,9,16,.5)]";
  return (
    <span aria-label={`${plus ? "plus " : ""}${pts} points${n !== "aucune" ? ` au lieu de ${avant}` : ""}`}
      className={`pointer-events-none absolute z-10 flex flex-col items-end gap-[3px] ${place}`}>
      {/* Le prix : un seul bloc compact, le chiffre en grand, « pts » posé sur sa ligne de base */}
      <span aria-hidden className={`flex items-baseline gap-[3px] rounded-[10px] leading-none lg:rounded-xl ${grand ? "px-2.5 pb-1.5 pt-1.5 lg:px-3.5 lg:pb-2 lg:pt-2" : "px-2 pb-[5px] pt-1.5 lg:px-2.5 lg:pb-1.5 lg:pt-2"} ${halo} ${couleur}`}>
        <b className={`font-display font-normal leading-[.9] ${grand ? "text-[32px] lg:text-[46px]" : "text-[22px] lg:text-[30px]"}`}>{plus ? "+" : ""}{pts}</b>
        <span className={`font-extrabold uppercase tracking-wide ${grand ? "text-xs lg:text-[15px]" : "text-[10px] lg:text-xs"}`}>pts</span>
      </span>
      {n !== "aucune" && <AncienPrix avant={avant!} court={etroit} className="shadow-[0_2px_6px_rgba(12,9,16,.4)]" />}
    </span>
  );
}

/** Le logo du titre posé en bas à gauche d'une image horizontale, sur un dégradé sombre. Rien s'il n'y a pas de logo (le titre est écrit à côté). */
function LogoSurImage({ path, titre, grand }: { path?: string | null; titre: string; grand?: boolean }) {
  if (!path) return null;
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-encre/85 to-transparent" />
      <div className={`absolute inset-x-3 bottom-2.5 flex items-end ${grand ? "h-[22%] lg:inset-x-6 lg:bottom-5" : "h-[30%]"}`}>
        <Image src={`${TMDB}/${path.endsWith(".svg") ? "original" : grand ? "w500" : "w300"}${path}`} alt="" width={grand ? 500 : 300} height={grand ? 167 : 100} sizes={grand ? "320px" : "140px"}
          className={`max-h-full w-auto object-contain object-left-bottom drop-shadow-[0_1px_4px_rgba(0,0,0,.7)] ${grand ? "max-w-[50%]" : "max-w-[65%]"}`} />
      </div>
    </>
  );
}

/* ——— Une image de film, jamais recadrée : affiche 2:3 ou image 16:9 ——— */
function Vignette({ o, forme, remplir }: { o: Pick<Offre, "titre" | "posterPath" | "backdropPath" | "logoPath" | "accent">; forme: "p" | "w"; remplir?: boolean | "lg" }) {
  if (remplir) {
    const src = forme === "p" ? o.posterPath : o.backdropPath;
    return (
      <div className={`relative overflow-hidden rounded-[14px] bg-encre ${remplir === "lg" ? "aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1" : "min-h-0 flex-1"}`}>
        {src && <Image src={`${TMDB}/${forme === "p" ? "w500" : "w780"}${src}`} alt="" fill sizes="(max-width: 1024px) 50vw, 400px" className="object-cover" />}
        {forme === "w" && src && <LogoSurImage path={o.logoPath} titre={o.titre} grand />}
      </div>
    );
  }
  if (forme === "p") {
    return o.posterPath
      ? <div className="relative aspect-[2/3] overflow-hidden rounded-[14px] bg-encre"><Image src={`${TMDB}/w500${o.posterPath}`} alt="" fill sizes="(max-width: 1024px) 40vw, 280px" className="object-cover" /></div>
      : <Poster title={o.titre} accent={o.accent} posterPath={null} className="rounded-[14px]" />;
  }
  return o.backdropPath
    ? <div className="relative aspect-video overflow-hidden rounded-[14px] bg-encre"><Image src={`${TMDB}/w780${o.backdropPath}`} alt="" fill sizes="(max-width: 1024px) 90vw, 640px" className="object-cover" /><LogoSurImage path={o.logoPath} titre={o.titre} /></div>
    : <Backdrop title={o.titre} accent={o.accent} backdropPath={null} className="rounded-[14px]" />;
}

const PASTILLE = "rounded-full px-2 py-[3px] font-sans text-[11px] font-bold normal-case leading-none";

/** Une tuile : l'image, l'étiquette de points par-dessus, le nom et ses pastilles dessous. */
export function Tuile({ o, forme, ton, grand, remplir, format, etiquette, plus, pts, avant, sansPrix, className = "" }: {
  o: Offre; forme: "p" | "w"; ton: Ton; grand?: boolean; remplir?: boolean | "lg"; format?: boolean; etiquette?: string; plus?: boolean; pts?: number; avant?: number; sansPrix?: boolean; className?: string;
}) {
  const sur = ton === "bande";
  const quatreK = format && o.formats.includes("4K UHD");
  const valeur = pts ?? o.points;
  const logo = forme === "w" && !!o.logoPath && !!o.backdropPath; // le logo est sur l'image : pas de titre en texte en plus
  const pastilles = !!etiquette || quatreK || !!o.note;
  return (
    <Link href={`/film/${o.filmId}`} aria-label={sansPrix ? o.titre : `${o.titre}, ${valeur} points`} className={`flex min-w-0 flex-col ${remplir ? "min-h-0" : ""} ${className}`}>
      <div className={`relative flex flex-col ${remplir === true ? "min-h-0 flex-1" : remplir === "lg" ? "lg:min-h-0 lg:flex-1" : ""}`}>
        <Vignette o={o} forme={forme} remplir={remplir} />
        {!sansPrix && <Prix pts={valeur} avant={plus ? undefined : (avant ?? o.base)} plus={plus} ton={ton} grand={grand} etroit={forme === "p"} affiche={forme === "p"} />}
      </div>
      {(!logo || pastilles) && <span className={`mt-2 flex flex-wrap items-center gap-x-[7px] gap-y-1.5 font-display text-sm uppercase leading-[1.1] lg:mt-2.5 lg:text-[17px] ${sur ? "text-encre" : "text-white"}`}>
        {!logo && o.titre}
        {etiquette && <em className={`${PASTILLE} not-italic ${sur ? "bg-encre text-white" : "bg-orange text-encre"}`}>{etiquette}</em>}
        {quatreK && <em className={`${PASTILLE} not-italic ${sur ? "bg-encre text-white" : "bg-trait text-white"}`}>4K</em>}
        {o.note && <em className={`${PASTILLE} not-italic uppercase ${sur ? "bg-encre text-white" : "bg-trait text-white"}`}>{o.note}</em>}
      </span>}
    </Link>
  );
}

/* ——— La vedette : le film de ce soir ——— */
export interface VedetteDonnees { filmId: string; titre: string; posterPath: string | null; backdropPath: string | null; logoPath?: string | null; accent: Offre["accent"]; points?: number; avant?: number; kicker: string; texte: string; apres?: number }

export function Vedette({ v }: { v: VedetteDonnees }) {
  const n = v.points !== undefined ? niveau(v.points, v.avant) : "aucune";
  const promo = n !== "aucune";
  const grosse = n === "grosse";
  return (
    <>
      <Link href={`/film/${v.filmId}`} aria-label={`${v.titre}, ${v.points} points`} className="mx-5 mt-4 block lg:hidden">
        <Poster title={v.titre} accent={v.accent} posterPath={v.posterPath} className="rounded-t-[20px]" sizes="390px" priority />
        <div className="flex items-center gap-3.5 rounded-b-[20px] bg-orange px-4 py-3 text-encre">
          {v.points !== undefined && (
            <div className="flex flex-none flex-col items-start gap-1.5">
              <span className="flex items-baseline gap-1.5">
                <span className="font-display text-[56px] leading-[.9]">{v.points}</span>
                <span className="text-lg font-extrabold uppercase">pts</span>
              </span>
              {promo && <GainPromo pts={v.points} avant={v.avant!} grosse={grosse} taille="text-xs" />}
            </div>
          )}
          <div className="min-w-0 text-[15px] font-medium leading-snug"><b className="block text-xs font-extrabold uppercase tracking-[.08em]">{v.kicker}</b>{v.texte}</div>
        </div>
      </Link>
      <Link href={`/film/${v.filmId}`} aria-label={`${v.titre}, ${v.points} points`} className="mt-6 hidden overflow-hidden rounded-3xl bg-orange text-encre lg:grid lg:grid-cols-[1.95fr_1fr]">
        <div className="relative aspect-video bg-encre">
          {v.backdropPath
            ? <><Image src={`${TMDB}/w1280${v.backdropPath}`} alt="" fill sizes="780px" priority className="object-cover" /><LogoSurImage path={v.logoPath} titre={v.titre} grand /></>
            : <Backdrop title={v.titre} accent={v.accent} backdropPath={null} className="absolute inset-0 !aspect-auto h-full w-full" letterSize={160} />}
        </div>
        <div className="flex flex-col justify-center px-8 py-[30px]">
          <span className="text-[13px] font-extrabold uppercase tracking-[.1em]">{v.kicker}</span>
          <h1 className={v.backdropPath && v.logoPath ? "sr-only" : "m-0 mt-2 font-display text-[60px] font-normal uppercase leading-[.95]"}>{v.titre}</h1>
          {v.points !== undefined && (
            <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-2">
              <span className="font-display text-[110px] leading-[.95]">{v.points}</span>
              <span className="text-[26px] font-extrabold uppercase">pts</span>
              {promo && <GainPromo pts={v.points} avant={v.avant!} grosse={grosse} taille="text-[15px]" className="basis-full" />}
            </div>
          )}
          <p className="m-0 mt-1.5 text-base font-medium leading-snug">{v.texte}</p>
          {v.apres !== undefined && <div className="mt-[18px] rounded-[14px] bg-encre px-[18px] py-3.5 text-[17px] font-medium text-white">Tu passerais à <b className="font-bold">{v.apres} pts</b></div>}
          {v.points !== undefined && <div className="mt-3 text-[13px] text-encre/75">Les points arrivent quand tu le notes sur <b className="text-encre">Letterboxd</b></div>}
        </div>
      </Link>
      {v.points !== undefined && <div className="mt-2.5 text-center text-[13px] text-doux lg:hidden">Les points arrivent quand tu le notes sur <b className="text-white">Letterboxd</b></div>}
    </>
  );
}

/* ——— Les meilleures affaires : un bento de 4 tuiles ——— */
export function MeilleuresAffaires({ films }: { films: Offre[] }) {
  if (films.length < 3) return null;
  const [a, b, c, d] = films;
  const zones = films.length >= 4 ? "bento-4" : "bento-3";
  return (
    <section aria-label="Les meilleures affaires" className="mt-[30px] pb-[34px] lg:mt-11 lg:pb-12">
      <div className="mx-5 mb-3 flex items-baseline justify-between gap-3 lg:mx-0 lg:mb-4">
        <h2 className="m-0 whitespace-nowrap font-display text-[27px] font-normal uppercase tracking-[.02em] lg:text-[40px]">Les meilleures affaires</h2>
        <span className="text-xs font-extrabold uppercase tracking-[.08em] text-doux">Ce soir</span>
      </div>
      <div className={`mx-5 grid gap-x-2.5 gap-y-2.5 -mt-2 pt-[30px] lg:mx-0 lg:gap-x-3.5 lg:gap-y-3 ${zones}`}>
        <Tuile o={a} forme="p" ton="fond" grand remplir etiquette={a.promos[0]} className="[grid-area:a]" />
        <Tuile o={b} forme="w" ton="fond" etiquette={b.promos[0]} className="[grid-area:b]" />
        <Tuile o={c} forme="w" ton="fond" etiquette={c.promos[0]} className="[grid-area:c]" />
        {d && <Tuile o={d} forme="w" ton="fond" grand remplir="lg" etiquette={d.promos[0]} className="[grid-area:d]" />}
      </div>
    </section>
  );
}

/* ——— Mode PROMO : un multiplicateur sur tout le catalogue. Un seul grand bloc, le bandeau fait le reste sur les autres pages ——— */
export function ModePromoAccueil({ s }: { s: Special }) {
  const x = multDe(s);
  return (
    <section aria-label="Promo sur tout le catalogue" className="mx-5 mt-4 rounded-[28px] bg-orange p-[22px] text-encre lg:mx-0 lg:mt-6 lg:flex lg:items-end lg:justify-between lg:gap-10 lg:px-9 lg:py-8">
      <div>
        <span className="inline-block rounded-full bg-encre px-3 py-[5px] text-xs font-extrabold uppercase tracking-[.08em] text-white">{TYPE[s.portee]} · <Decompte fin={s.fin} secours={`jusqu'au ${dateCourte(s.fin)}`} /></span>
        <div className="mt-2.5 font-display text-[64px] uppercase leading-[.95] lg:text-[130px]">Tout ×{String(x).replace(".", ",")}</div>
      </div>
      <div className="mt-2.5 lg:mt-0 lg:max-w-[420px] lg:pb-2 lg:text-right">
        <b className="block text-xl font-extrabold leading-tight">{s.titre}</b>
        <p className="m-0 mt-1 text-base leading-snug lg:text-lg">{s.desc} Se cumule avec les autres promos du jour.</p>
      </div>
    </section>
  );
}

/* ——— Une bande de promo : toute la section dans la couleur de la promo ——— */
const TYPE: Record<Special["portee"], string> = { jour: "Promo du jour", evenement: "Événement", "3j": "3 jours", "2s": "2 semaines", mois: "Le mois" };
/** L'étiquette en haut d'une bande : le genre de promo, puis le temps qu'il reste avant sa fin (décompte vivant). */
function Etiquette({ p }: { p: Promo }) {
  const s = p.special;
  return <>{p.saga ? "Marathon" : TYPE[s.portee]} · <Decompte fin={s.fin} secours={`jusqu'au ${dateCourte(s.fin)}`} /></>;
}
const tailleTitre = (t: string) => (t.length <= 14 ? "text-[56px] lg:text-[112px]" : t.length <= 24 ? "text-[42px] lg:text-[80px]" : "text-[32px] lg:text-[56px]");

function Pourquoi({ texte }: { texte: string }) {
  const m = /^(\d+ films?|Toute ta collection)(.*)$/.exec(texte);
  return (
    <div className="mt-3.5 flex items-start gap-2.5 text-sm leading-[1.4] lg:mt-[18px] lg:text-base">
      <small className="mt-px flex-none rounded-full bg-encre px-2.5 py-[3px] text-[11px] font-extrabold uppercase tracking-[.08em] text-white">Pourquoi</small>
      <span>{m ? <><b className="font-extrabold">{m[1]}</b>{m[2]}</> : texte}</span>
    </div>
  );
}

function Notice({ jeu, total }: { jeu: Jeu; total: number }) {
  const { niveau, points } = jeu;
  const apres = points + total;
  const pct = niveau.suivant === null ? 100 : Math.min(100, Math.round(((apres - niveau.min) / (niveau.suivant - niveau.min)) * 100));
  const manque = niveau.suivant === null ? 0 : niveau.suivant - apres;
  return (
    <div className="flex flex-col justify-center gap-3.5 rounded-[14px] bg-fond px-4 py-3 text-sm text-clair lg:px-[30px] lg:py-[26px] lg:text-[22px] lg:leading-[1.3]">
      <span>
        {niveau.suivant === null ? "Tu es au sommet." : manque > 0 ? <>Il te manque {manque} pts pour devenir <b className="text-white">{niveau.suivantNom}</b></> : <>Tu deviendrais <b className="text-white">{niveau.suivantNom}</b></>}
      </span>
      <span className="hidden h-3 overflow-hidden rounded-full bg-trait lg:block"><span className="block h-full rounded-full bg-jaune" style={{ width: `${pct}%` }} /></span>
      <b className="hidden text-xl text-white lg:block">{Math.min(apres, niveau.suivant ?? apres)} / {niveau.suivant ?? apres}</b>
    </div>
  );
}

/* ——— Le cinéma : les films à l'affiche au Canada, pas dans ta collection. Un tap ouvre le film sur Letterboxd, là où les points se gagnent. ——— */
function TuileSalle({ f, pts, sur }: { f: FilmAffiche; pts: number; sur: boolean }) {
  return (
    <Link href={`/cinema/${f.tmdbId}`} aria-label={`${f.titre}, ${pts} points au cinéma`} className="flex min-w-0 w-[112px] flex-none flex-col lg:w-[212px]">
      <div className="relative aspect-[2/3] overflow-hidden rounded-[14px] bg-encre"><Image src={`${TMDB}/w500${f.posterPath}`} alt="" fill sizes="(max-width: 1024px) 40vw, 240px" className="object-cover" /></div>
      <span className={`mt-2 font-display text-sm uppercase leading-[1.1] lg:mt-2.5 lg:text-[17px] ${sur ? "text-encre" : "text-white"}`}>{f.titre}</span>
    </Link>
  );
}

/** La rangée : une seule ligne qui défile de côté, sur mobile comme sur ordinateur. */
function RangeeAffiche({ films, jeu, sur }: { films: FilmAffiche[]; jeu: Jeu; sur: boolean }) {
  const { points } = jeu.cinema;
  return (
    <div className="defile -mx-5 -mt-1 lg:-mt-3 flex gap-2.5 overflow-x-auto overflow-y-hidden px-5 pb-1 pt-11 lg:mx-0 lg:gap-3.5 lg:px-0 lg:pt-12 defile-large">
      {films.map((f) => <TuileSalle key={f.tmdbId} f={f} pts={points} sur={sur} />)}
    </div>
  );
}

/** La bande du cinéma quand aucun spécial cinéma n'est en cours : sobre, dans la couleur des cartes. */
export function BandeAffiche({ films, jeu }: { films: FilmAffiche[]; jeu: Jeu }) {
  if (!films.length) return null;
  return (
    <section aria-label="À l'affiche au cinéma" id="affiche" className="relative ml-[calc(50%-50vw)] mt-[34px] w-screen scroll-mt-3 bg-carte lg:mt-12">
      <div className="mx-auto max-w-[430px] px-5 pb-[30px] pt-7 lg:max-w-[1280px] lg:px-12 lg:pb-[52px] lg:pt-12">
        <div className="relative lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-8">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-encre px-[11px] py-[5px] text-[11px] font-extrabold uppercase tracking-[.08em] text-white">Au cinéma · au Canada</span>
            <h2 className="m-0 mt-3.5 max-w-[62%] font-display text-[42px] font-normal uppercase leading-none lg:max-w-none lg:text-[80px]">À l'affiche</h2>
            <p className="m-0 mt-2 text-[15px] font-semibold text-clair lg:text-[19px]">Un film vu en salle rapporte {jeu.cinema.points} pts et ne te coûte jamais de points. Une sortie, ça se mérite.</p>
          </div>
          <span className="absolute right-0 top-0 rounded-2xl bg-encre px-3 py-1.5 font-display text-[44px] leading-none text-white lg:hidden">+{jeu.cinema.points} pts</span>
          <div className="hidden text-right font-display text-[72px] uppercase leading-none lg:block">+{jeu.cinema.points} pts</div>
        </div>
        <RangeeAffiche films={films} jeu={jeu} sur={false} />
        <p className="m-0 mt-3.5 text-[13px] text-doux lg:text-sm">Les 10 films les plus populaires à l'affiche. Un tap sur une affiche ouvre sa fiche. Les points arrivent quand tu notes le film sur <b className="text-white">Letterboxd</b>.</p>
      </div>
    </section>
  );
}

export function Bande({ p, index, jeu, affiche = [] }: { p: Promo; index: number; jeu: Jeu; affiche?: FilmAffiche[] }) {
  const s = p.special;
  const nj = nbJours(s.debut, s.fin);
  const multi = s.portee !== "jour" && nj > 1 && nj <= 7;
  const pos = multi ? Math.min(nj, Math.max(1, nbJours(s.debut, jeu.aujourdhui))) : 0;
  const gros = p.accroche.startsWith("×") || p.disposition === "affiche" || p.disposition === "saga";
  const variante = index % 2; // une bande sur deux met le grand format en premier
  return (
    <section id={`promo-${index}`} aria-label={s.titre} className={`relative ml-[calc(50%-50vw)] w-screen scroll-mt-3 text-encre ${FOND[p.teinte]}`}>
      <div className="mx-auto max-w-[430px] px-5 pb-[30px] pt-7 lg:max-w-[1280px] lg:px-12 lg:pb-[52px] lg:pt-12">
        <div className="relative lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-8">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-encre px-[11px] py-[5px] text-[11px] font-extrabold uppercase tracking-[.08em] text-white"><Etiquette p={p} /></span>
            <h2 className={`m-0 mt-3.5 font-display font-normal uppercase leading-none ${tailleTitre(s.titre)} ${gros ? "max-w-[62%] lg:max-w-none" : ""}`}>{s.titre}</h2>
            <p className="m-0 mt-2 text-[15px] font-semibold lg:text-[19px]">{s.desc}</p>
            {multi && (
              <div className="mt-3.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[.06em]">
                {Array.from({ length: nj }, (_, i) => <i key={i} className={`h-1.5 w-[26px] rounded-full ${i < pos ? "bg-encre" : "bg-encre/25"}`} />)}
                <span className="ml-1.5">Jour {pos} sur {nj}</span>
              </div>
            )}
          </div>
          {gros && <span className="absolute right-0 top-0 rounded-2xl bg-encre px-3 py-1.5 font-display text-[44px] leading-none text-white lg:hidden">{p.accroche.replace(" points", "")}</span>}
          <div className="hidden text-right font-display text-[72px] uppercase leading-none lg:block">{p.accroche}</div>
        </div>
        <Pourquoi texte={p.pourquoi} />
        <Corps p={p} variante={variante} jeu={jeu} affiche={affiche} />
        {(p.total ?? 0) > p.films.length && (
          <Link href={lienPromo(s.id)} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-encre px-5 text-[15px] font-bold text-white">Voir les {p.total} films de la promo</Link>
        )}
      </div>
    </section>
  );
}

function Corps({ p, variante, jeu, affiche }: { p: Promo; variante: number; jeu: Jeu; affiche: FilmAffiche[] }) {
  const f = p.films;
  if (p.disposition === "saga" && p.saga) return <CorpsSaga nom={p.saga.nom} cagnotte={p.saga.cagnotte} etapes={p.saga.etapes} />;
  if (p.disposition === "affiche") return affiche.length ? <RangeeAffiche films={affiche} jeu={jeu} sur /> : null;
  if (p.disposition === "serie" && p.jours) {
    const reste = p.jours.filter((j) => j.etat !== "ok").length;
    return (
      <>
        <div className="mt-[18px] flex gap-2.5 lg:max-w-[640px]">
          {p.jours.map((j, i) => (
            <div key={j.date} className="flex flex-1 flex-col items-center gap-1.5 text-xs font-bold uppercase tracking-[.06em]">
              <span aria-hidden className={`flex h-12 w-full items-center justify-center rounded-[14px] font-display text-[22px] ${j.etat === "ok" ? "bg-encre text-white" : j.etat === "aujourdhui" ? "border-2 border-encre" : "border-2 border-dashed border-encre/40"}`}>{j.etat === "ok" ? "✓" : j.etat === "rate" ? "–" : i + 1}</span>
              {jourDe(j.date).slice(0, 3)}
              <span className="sr-only">{j.etat === "ok" ? "fait" : j.etat === "rate" ? "manqué" : "à faire"}</span>
            </div>
          ))}
        </div>
        <p className="m-0 mt-3.5 text-[15px] font-semibold">{reste === 0 ? `Série complétée : +${p.bonus} pts.` : `Encore ${reste} jour${reste > 1 ? "s" : ""} : un film sur disque chaque jour pour décrocher +${p.bonus} pts.`}</p>
      </>
    );
  }
  if (p.disposition === "double" && f.length >= 2) {
    const total = f.reduce((a, x) => a + x.points, 0) + (p.bonus ?? 0);
    const carteTotal = (
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-[14px] bg-encre p-2 text-center text-white">
        <small className="text-[11px] font-extrabold uppercase tracking-[.1em] lg:text-[13px]">Total</small>
        <div className="mt-0.5 flex items-baseline gap-[3px]"><b className="font-display text-[58px] font-normal leading-none lg:text-[110px]">{total}</b><span className="text-[15px] font-extrabold uppercase lg:text-2xl">pts</span></div>
        <em className="mt-1 text-xs font-semibold not-italic leading-tight lg:text-[15px]">dont +{p.bonus}<br />de bonus</em>
      </div>
    );
    return (
      <div className="mt-4 lg:grid lg:grid-cols-[auto_1fr] lg:gap-3.5">
        {f.length === 2 ? (
          <div className="flex items-stretch gap-[7px] pt-6 lg:gap-3.5 lg:pt-5">
            <Tuile o={f[0]} forme="p" ton="bande" pts={f[0].points} className="w-24 flex-none lg:w-[168px]" />
            <i aria-hidden className="mt-[52px] flex-none self-start font-display text-[30px] not-italic lg:mt-24 lg:text-[50px]">+</i>
            <Tuile o={f[1]} forme="p" ton="bande" pts={f[1].points} className="w-24 flex-none lg:w-[168px]" />
            <i aria-hidden className="mt-[52px] flex-none self-start font-display text-[30px] not-italic lg:mt-24 lg:text-[50px]">=</i>
            {carteTotal}
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-6 lg:pt-5">
            <div className="grid grid-cols-3 gap-2.5 lg:gap-3.5">{f.map((x) => <Tuile key={x.filmId} o={x} forme="p" ton="bande" pts={x.points} />)}</div>
            <div className="flex">{carteTotal}</div>
          </div>
        )}
        <div className="mt-3 flex lg:mt-0 lg:pt-5"><div className="flex flex-1 flex-col [&>div]:flex-1"><Notice jeu={jeu} total={total} /></div></div>
      </div>
    );
  }
  if (p.disposition === "etagere" && f.length) {
    return (
      <div className="@container">
        <div className="defile -mx-5 -mt-1 lg:-mt-3 flex gap-2.5 overflow-x-auto overflow-y-hidden px-5 pb-1 pt-11 lg:mx-0 lg:gap-3.5 lg:px-0 lg:pt-12 defile-large">
          {f.map((x) => <Tuile key={x.filmId} o={x} forme="p" ton="bande" format className="w-[112px] flex-none lg:w-[calc((100cqw-70px)/6)]" />)}
        </div>
      </div>
    );
  }
  if (p.disposition === "selection" && f.length) {
    const [grand, ...autres] = f;
    const n = autres.length;
    const first = (cls: string): ReactNode => <Tuile o={grand} forme="w" ton="bande" grand format etiquette="Le plus payant" className={cls} />;
    // grand format à gauche, puis les affiches qui défilent : le grand fait 40 % de la largeur, une affiche 15 % (même hauteur que le grand format)
    const LG = "lg:w-[15cqw]";
    return (
      <div className="@container">
        {variante === 0 ? (
          <div className="mt-4 lg:-mt-2 flex flex-col pt-6 lg:flex-row lg:items-start lg:gap-3.5 lg:overflow-x-auto lg:overflow-y-hidden lg:pt-11 defile defile-large">
            {first("lg:w-[40cqw] lg:flex-none")}
            {n > 0 && <div className="defile -mx-5 flex gap-2.5 overflow-x-auto overflow-y-hidden px-5 pb-1 -mt-4 pt-11 lg:contents">
              {autres.map((x) => <Tuile key={x.filmId} o={x} forme="p" ton="bande" format className={`w-[122px] flex-none ${LG}`} />)}
            </div>}
          </div>
        ) : (
          <div className="defile -mx-5 -mt-1 lg:-mt-3 flex items-start gap-2.5 overflow-x-auto overflow-y-hidden px-5 pb-1 pt-11 lg:mx-0 lg:gap-3.5 lg:px-0 lg:pt-12 defile-large">
            {first("w-[252px] flex-none lg:w-[40cqw]")}
            {autres.map((x) => <Tuile key={x.filmId} o={x} forme="p" ton="bande" format className={`w-[95px] flex-none ${LG}`} />)}
          </div>
        )}
      </div>
    );
  }
  return null;
}

/** Marathon de saga : une affiche par film (✓ fait, ou les points qu'il rapporte), puis la cagnotte qui tombe quand tout est vu. */
function EtapeAffiche({ e }: { e: EtapeSaga }) {
  const href = e.cinema ? `/cinema/${e.tmdbId}` : `/film/${e.filmId}`;
  return (
    <Link href={href} aria-label={`${e.titre}${e.fait ? ", vu" : `, à voir, ${e.points} points`}${e.cinema ? ", au cinéma" : ""}`} className="flex w-[112px] flex-none flex-col lg:w-[168px]">
      <div className="relative flex flex-col">
        {e.posterPath
          ? <div className={`relative aspect-[2/3] overflow-hidden rounded-[14px] bg-encre ${e.fait ? "opacity-60" : ""}`}><Image src={`${TMDB}/w500${e.posterPath}`} alt="" fill sizes="(max-width: 1024px) 40vw, 168px" className="object-cover" /></div>
          : <Poster title={e.titre} accent="O" posterPath={null} className="rounded-[14px]" />}
        {e.fait
          ? <span aria-hidden className="absolute right-[-12px] top-[-20px] z-10 flex size-10 items-center justify-center rounded-full bg-encre font-display text-[22px] text-white shadow-[0_3px_10px_rgba(12,9,16,.5)] lg:size-12 lg:text-[26px]">✓</span>
          : <Prix pts={e.points} plus ton="bande" etroit affiche />}
      </div>
      <span className="mt-2 flex flex-wrap items-center gap-x-[7px] gap-y-1.5 font-display text-sm uppercase leading-[1.1] text-encre lg:mt-2.5 lg:text-[17px]">
        {e.titre}
        {e.cinema && <em className={`${PASTILLE} bg-encre not-italic text-white`}>Au cinéma</em>}
      </span>
    </Link>
  );
}

export function CorpsSaga({ nom, cagnotte, etapes }: { nom: string; cagnotte: number; etapes: EtapeSaga[] }) {
  const aVoir = etapes.filter((e) => !e.fait), reste = aVoir.length;
  const total = aVoir.reduce((t, e) => t + e.points, 0) + cagnotte;
  return (
    <div className="defile -mx-5 -mt-1 lg:mt-4 flex items-start gap-2.5 overflow-x-auto overflow-y-hidden px-5 pb-1 pt-11 lg:mx-0 lg:gap-3.5 lg:overflow-visible lg:px-0 lg:pt-5">
      {etapes.map((e, i) => (
        <Fragment key={e.tmdbId}>
          {i > 0 && <i aria-hidden className="mt-[52px] flex-none self-start font-display text-[30px] not-italic lg:mt-24 lg:text-[50px]">+</i>}
          <EtapeAffiche e={e} />
        </Fragment>
      ))}
      <i aria-hidden className="mt-[52px] flex-none self-start font-display text-[30px] not-italic lg:mt-24 lg:text-[50px]">=</i>
      <div className="flex min-h-[168px] w-[150px] flex-none flex-col items-center justify-center rounded-[14px] bg-encre p-3 text-center text-white lg:min-h-[252px] lg:w-auto lg:flex-1">
        <small className="text-[11px] font-extrabold uppercase tracking-[.1em] lg:text-[13px]">Encore à gagner</small>
        <div className="mt-0.5 flex items-baseline gap-[3px]"><b className="font-display text-[58px] font-normal leading-none lg:text-[110px]">{total}</b><span className="text-[15px] font-extrabold uppercase lg:text-2xl">pts</span></div>
        <em className="mt-1 text-xs font-semibold not-italic leading-tight lg:text-[15px]">dont +{cagnotte} de cagnotte<br />à la fin de {nom} ({reste} film{reste > 1 ? "s" : ""} à voir)</em>
      </div>
    </div>
  );
}

/** Les puces de promo, en haut de l'accueil : chacune mène à sa bande. */
export const lienPromo = (id: string) => `/promo/${encodeURIComponent(id)}`;

export function PucesPromos({ promos, autres = [] }: { promos: Promo[]; autres?: Special[] }) {
  return (
    <>
      {promos.map((p, i) => (
        <Link key={p.special.id} href={lienPromo(p.special.id)} className={`flex min-h-11 flex-none items-center gap-[7px] rounded-full border-2 border-transparent px-4 text-[15px] font-semibold text-encre ${FOND[p.teinte]}`}>
          {p.special.titre.length > 22 ? p.special.court : p.special.titre}
          <b className="rounded-full bg-encre px-[7px] py-px text-xs font-bold text-white">{p.accroche.replace(/ pts| points/, "").replace("Jusqu'à ", "")}</b>
        </Link>
      ))}
      {autres.length > 0 && (
        <a href="#autres-promos" className="flex min-h-11 flex-none items-center gap-[7px] rounded-full border-2 border-trait px-4 text-[15px] font-semibold text-white">
          {autres.length === 1 ? autres[0].court : `${autres.length} autres promos`}
        </a>
      )}
    </>
  );
}

/** Les promos qui n'ont aucun film à montrer (un bonus sur tout, un jour de grâce…) : une carte chacune, pour qu'aucune ne passe inaperçue. */
export function AutresPromos({ promos }: { promos: Special[] }) {
  if (!promos.length) return null;
  return (
    <section id="autres-promos" aria-label="Autres promos du jour" className="mx-5 mt-[34px] scroll-mt-3 lg:mx-0 lg:mt-12">
      <h2 className="m-0 text-[22px] font-bold lg:font-display lg:text-[40px] lg:font-normal lg:uppercase">Aussi aujourd'hui</h2>
      <ul className="m-0 mt-3 grid list-none gap-2.5 p-0 lg:grid-cols-2 lg:gap-3.5">
        {promos.map((s) => (
          <li key={s.id}><Link href={lienPromo(s.id)} className="flex items-center gap-3.5 rounded-[22px] bg-carte p-3.5 lg:gap-5 lg:p-5">
            <span className={`flex min-h-14 min-w-[84px] flex-none items-center justify-center rounded-2xl px-3 text-center font-display text-[26px] uppercase leading-none text-encre lg:min-w-[120px] lg:text-[34px] ${FOND[PREFEREE_TEINTE[s.portee]]}`}>{accroche(s)}</span>
            <div className="min-w-0">
              <b className="block text-[17px] font-bold leading-tight lg:text-xl">{s.titre}</b>
              <p className="m-0 mt-1 text-[15px] leading-snug text-doux">{s.desc}</p>
            </div>
          </Link></li>
        ))}
      </ul>
    </section>
  );
}
