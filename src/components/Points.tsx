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

const GENRE: Record<Special["portee"], string> = { jour: "Spécial du jour", "3j": "Promo de 3 jours", "2s": "Promo de 2 semaines", mois: "Promo du mois", evenement: "Événement" };

/** Combien de temps il reste, en toutes lettres : ça pousse à agir. */
const restant = (s: Special, n: number) => (n <= 0 ? "Se termine ce soir" : n === 1 ? "Plus qu'un jour" : s.portee === "jour" ? "Aujourd'hui seulement" : `Plus que ${n} jours · jusqu'au ${court(s.fin)}`);

/** Étiquette de prix sur une carte : l'ancien prix barré, le nouveau en gros. */
export function Etiquette({ o, className = "" }: { o: { base: number; points: number }; className?: string }) {
  return (
    <span aria-label={`${o.points} points au lieu de ${o.base}`} className={`pointer-events-none absolute right-2 top-2 flex items-baseline gap-1 rounded-full bg-orange px-2.5 py-1 font-bold leading-none text-encre shadow-[0_4px_12px_rgba(12,9,16,.45)] ${className}`}>
      <s className="text-[11px] font-semibold opacity-60">{o.base}</s><span className="text-[15px]">{o.points}</span><span className="text-[10px] uppercase">pts</span>
    </span>
  );
}

/** Promotions en cours, une bannière par promo avec les films qu'elle touche. Les événements et grosses promos sont en orange. */
export function Promotions({ jeu }: { jeu: Jeu }) {
  return (
    <section aria-label="Promotions" className="mt-8">
      <div className="mx-5 lg:mx-0 flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-display text-[34px] font-normal uppercase leading-none tracking-[.02em]">Promotions</h2>
        <span className="text-sm font-semibold text-doux">{jeu.promos.length} en cours</span>
      </div>
      <div className="mt-4 flex flex-col gap-7">
        {jeu.promos.map((p) => {
          const s = p.special, fort = s.rare || s.portee === "evenement", urgent = p.restant <= 0;
          return (
            <article key={s.id} aria-label={s.titre} className="flex flex-col gap-3">
              <div className={`mx-5 lg:mx-0 flex flex-col gap-2 rounded-[28px] p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:p-7 ${fort ? "bg-orange text-encre" : s.portee === "jour" ? "bg-jaune text-encre" : "bg-bleu text-encre"}`}>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-encre px-2.5 py-1 text-[11px] font-bold uppercase tracking-[.1em] text-white">{GENRE[s.portee]}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[.1em] ${urgent ? "bg-white text-encre" : "bg-encre/15"}`}>{restant(s, p.restant)}</span>
                  </div>
                  <h3 className="m-0 font-display text-[30px] font-normal uppercase leading-none lg:text-[40px]">{s.titre}</h3>
                  <p className="m-0 max-w-[560px] text-[15px] font-medium leading-snug">{s.desc}</p>
                </div>
                <div className="font-display text-[56px] uppercase leading-none lg:text-[72px] lg:text-right">{p.accroche}</div>
              </div>
              {p.films.length > 0 ? (
                <div className="rail mx-5 lg:mx-0 gap-3">
                  {p.films.map((f) => (
                    <Link key={f.filmId} href={`/film/${f.filmId}`} aria-label={`${f.titre}, ${f.points} points`} className="flex w-[116px] flex-none flex-col gap-1.5 lg:w-[150px]">
                      <div className="relative">
                        <Poster title={f.titre} accent={f.accent} posterPath={f.posterPath} sizes="150px" className="w-full rounded-xl" />
                        {f.points > f.base && <span className="absolute left-1.5 top-1.5 rounded-full bg-orange px-2 py-0.5 text-[11px] font-bold uppercase text-encre">Promo</span>}
                      </div>
                      <div className="truncate text-sm font-semibold leading-tight">{f.titre}</div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-[26px] leading-none text-jaune">{f.points}</span>
                        <span className="text-xs font-semibold uppercase text-doux">pts</span>
                        {f.points > f.base && <s className="text-sm text-indice">{f.base}</s>}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mx-5 lg:mx-0 text-sm text-doux">Aucun disque de ta pile n'en profite pour l'instant.</div>
              )}
            </article>
          );
        })}
      </div>
      {jeu.demain.length > 0 && <div className="mx-5 lg:mx-0 mt-5 rounded-2xl border-2 border-dashed border-trait p-4 text-[15px] text-doux"><b className="text-white">Demain :</b> {jeu.demain.map((x) => `${x.titre} (${GENRE[x.portee].toLowerCase()})`).join(" · ")}</div>}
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
