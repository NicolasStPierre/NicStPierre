import Link from "next/link";
import { Poster } from "@/components/Poster";
import { dateFr } from "@/lib/format";
import type { Jeu } from "@/lib/jeu";
import type { Special } from "@/lib/speciaux";

const barre = (j: Jeu) => {
  const { niveau, points } = j;
  return niveau.suivant === null ? 100 : Math.round(((points - niveau.min) / (niveau.suivant - niveau.min)) * 100);
};

/** Accueil : où tu en es, en une ligne. Le détail est sur la page Stats. */
export function CartePoints({ jeu }: { jeu: Jeu }) {
  const { points, niveau, semaine } = jeu;
  return (
    <Link href="/niveaux" className="mx-5 lg:mx-0 mt-5 flex items-center gap-4 rounded-3xl bg-carte p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <div className="truncate text-base font-semibold">Niv. {niveau.n} · {niveau.nom}</div>
          <div className="flex-none text-sm font-semibold text-jaune">{semaine === 0 ? "Regarde un disque" : `${semaine > 0 ? "+" : ""}${semaine} pts cette semaine`}</div>
        </div>
        <div role="progressbar" aria-label="Progression vers le niveau suivant" aria-valuemin={0} aria-valuemax={100} aria-valuenow={barre(jeu)} className="h-2.5 overflow-hidden rounded-full bg-trait">
          <div className="h-full rounded-full bg-jaune" style={{ width: `${barre(jeu)}%` }} />
        </div>
      </div>
      <div className="flex-none text-right"><span className="font-display text-[34px] leading-none">{points}</span><span className="ml-1 text-sm text-doux">pts</span></div>
    </Link>
  );
}

const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const court = (iso: string) => `${Number(iso.slice(8))} ${mois[Number(iso.slice(5, 7)) - 1]}`;
const duree = (s: Special) => ({ jour: "Aujourd'hui seulement", "3j": `3 jours · jusqu'au ${court(s.fin)}`, "2s": `2 semaines · jusqu'au ${court(s.fin)}`, mois: `Tout le mois · jusqu'au ${court(s.fin)}`, evenement: s.debut === s.fin ? "Événement · aujourd'hui seulement" : `Événement · jusqu'au ${court(s.fin)}` })[s.portee];

/** Spéciaux en vigueur : événements du calendrier, promos du mois, de 2 semaines, de 3 jours, puis le spécial du jour. Les événements et grosses promos sont en orange. */
export function SpeciauxDuJour({ jeu }: { jeu: Jeu }) {
  const carte = (s: Special) => {
    const fort = s.rare || s.portee === "evenement";
    return (
      <li key={s.id} className={`flex flex-col gap-1 rounded-3xl p-4 ${fort ? "bg-orange text-encre" : "bg-carte"}`}>
        <div className={`text-[12px] font-bold uppercase tracking-[.1em] ${fort ? "" : "text-jaune"}`}>{duree(s)}</div>
        <div className="text-lg font-semibold leading-tight">{s.titre}</div>
        <div className={`text-[15px] leading-snug ${fort ? "text-encre/80" : "text-doux"}`}>{s.desc}</div>
      </li>
    );
  };
  return (
    <section aria-label="Spéciaux" className="mt-6">
      <h2 className="mx-5 lg:mx-0 m-0 text-xl font-bold">Spéciaux en cours</h2>
      <ul className="m-0 mx-5 lg:mx-0 mt-3 grid list-none gap-2.5 p-0 lg:grid-cols-3">{jeu.speciaux.map(carte)}</ul>
      {jeu.demain.length > 0 && <div className="mx-5 lg:mx-0 mt-2.5 text-sm text-doux">Demain : {jeu.demain.map((s) => s.titre).join(" · ")}</div>}
    </section>
  );
}

/** À prendre : les films qui rapportent le plus, ceux que tu devrais voir en premier. */
export function PlusGrosPoints({ jeu }: { jeu: Jeu }) {
  if (jeu.aGagner.length === 0) return null;
  return (
    <section aria-label="Points à gagner" className="mt-6">
      <h2 className="mx-5 lg:mx-0 m-0 text-xl font-bold">Les plus gros points à prendre aujourd'hui</h2>
      <div className="rail mx-5 lg:mx-0 mt-3 gap-3">
        {jeu.aGagner.map((f) => (
          <Link key={f.filmId} href={`/film/${f.filmId}`} aria-label={`${f.titre}, ${f.points} points`} className="relative block w-[112px] flex-none lg:w-[150px]">
            <Poster title={f.titre} accent={f.accent} posterPath={f.posterPath} sizes="150px" className="w-full rounded-xl" />
            <span className={`absolute left-1.5 top-1.5 rounded-full px-2.5 py-1 text-sm font-bold text-encre ${f.points > f.base ? "bg-orange" : "bg-jaune"}`}>{f.points > f.base ? <><s className="mr-1 font-medium opacity-60">{f.base}</s>+{f.points}</> : `+${f.points}`}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Stats : niveau, barème et derniers points gagnés. */
export function Progression({ jeu }: { jeu: Jeu }) {
  const { points, niveau, visionnements, recents } = jeu;
  return (
    <section id="points" aria-label="Points" className="scroll-mt-4">
      <h2 className="mx-5 lg:mx-0 mt-8 mb-3 text-[22px] font-semibold">Tes points</h2>
      <div className="mx-5 lg:mx-0 flex flex-col gap-2 rounded-[28px] bg-orange p-6 text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Niveau {niveau.n}</div>
        <div className="font-display text-[44px] uppercase leading-none">{niveau.nom}</div>
        <div className="flex items-baseline gap-2"><span className="font-display text-[64px] leading-none">{points}</span><span className="text-xl font-semibold">points</span></div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={barre(jeu)} className="h-3 overflow-hidden rounded-full bg-encre/25"><div className="h-full rounded-full bg-encre" style={{ width: `${barre(jeu)}%` }} /></div>
        <div className="text-[15px] font-medium">{niveau.suivant === null ? "Niveau maximum." : `Encore ${niveau.suivant - points} pts pour devenir ${niveau.suivantNom}.`} {visionnements} visionnement{visionnements > 1 ? "s" : ""} sur disque.{jeu.perdu < 0 ? ` ${jeu.perdu} pts perdus ailleurs ce mois-ci.` : ""}</div>
      </div>
      <Link href="/niveaux" className="mx-5 lg:mx-0 mt-2.5 flex min-h-12 items-center justify-center rounded-full border-2 border-trait text-base font-semibold">Voir tous les niveaux</Link>
      <div className="mx-5 lg:mx-0 mt-2.5 rounded-3xl bg-carte p-5">
        <div className="text-[13px] font-bold uppercase tracking-[.1em] text-doux">Comment gagner des points</div>
        <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 text-[15px]">
          <li className="flex justify-between gap-3"><span>Voir un film de ta collection pour la première fois</span><b className="text-jaune">+3 à +10</b></li>
          <li className="flex justify-between gap-3"><span>Le revoir</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Dans la semaine de l'achat</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Un disque qui attendait depuis un an</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Spéciaux du jour (promos, doubles, bonus)</span><b className="text-jaune">variable</b></li>
          <li className="flex justify-between gap-3"><span>Un film regardé ailleurs que sur disque</span><b className="text-orange">−5</b></li>
        </ul>
        <div className="mt-2 text-[13px] leading-snug text-doux">Les films que tu as le plus intérêt à aimer, d'après tes notes Letterboxd, valent 10. Les autres descendent jusqu'à 3. Tout vient de ton journal Letterboxd. Un film vu avant l'achat du disque, ou pas dans ta collection, te coûte 5 pts. Seuls les 30 derniers jours comptent pour les pertes.</div>
      </div>
      {recents.length > 0 && (
        <ul className="mx-5 lg:mx-0 m-0 mt-2.5 flex list-none flex-col gap-1.5 p-0">
          {recents.map((g, i) => (
            <li key={`${g.filmId}-${g.date}-${i}`} className="flex items-center justify-between gap-3 rounded-2xl bg-carte px-4 py-3">
              <div className="min-w-0"><div className="truncate text-base font-semibold">{g.titre}</div><div className="text-sm text-doux">{dateFr(g.date)}{g.raisons.length ? ` · ${g.raisons.join(", ")}` : ""}</div></div>
              <b className={`flex-none text-lg ${g.points < 0 ? "text-orange" : "text-jaune"}`}>{g.points > 0 ? "+" : "−"}{Math.abs(g.points)}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
