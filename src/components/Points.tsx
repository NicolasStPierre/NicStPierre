import Link from "next/link";
import { dateFr } from "@/lib/format";
import type { Jeu } from "@/lib/jeu";

const barre = (j: Jeu) => {
  const { niveau, points } = j;
  return niveau.suivant === null ? 100 : Math.round(((points - niveau.min) / (niveau.suivant - niveau.min)) * 100);
};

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
        <div className="text-[15px] font-medium">{niveau.suivant === null ? "Niveau maximum." : `Encore ${niveau.suivant - points} pts pour devenir ${niveau.suivantNom}.`} {visionnements} visionnement{visionnements > 1 ? "s" : ""} sur disque.{jeu.perdu < 0 ? ` ${jeu.perdu} pts perdus en revoyant ailleurs ce mois-ci.` : ""}</div>
      </div>
      <Link href="/niveaux" className="mx-5 lg:mx-0 mt-2.5 flex min-h-12 items-center justify-center rounded-full border-2 border-trait text-base font-semibold">Voir tous les niveaux</Link>
      <div className="mx-5 lg:mx-0 mt-2.5 rounded-3xl bg-carte p-5">
        <div className="text-[13px] font-bold uppercase tracking-[.1em] text-doux">Comment gagner des points</div>
        <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 text-[15px]">
          <li className="flex justify-between gap-3"><span>Voir un film de ta collection pour la première fois</span><b className="text-jaune">+3 à +10</b></li>
          <li className="flex justify-between gap-3"><span>Le revoir</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Dans la semaine de l'achat</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Un disque qui attendait depuis un an</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Un film vu au cinéma (rien à perdre)</span><b className="text-jaune">+5</b></li>
          <li className="flex justify-between gap-3"><span>Spéciaux du jour (promos, doubles, bonus)</span><b className="text-jaune">variable</b></li>
          <li className="flex justify-between gap-3"><span>Un film déjà vu, revu ailleurs que sur disque</span><b className="text-orange">−5</b></li>
          <li className="flex justify-between gap-3"><span>Idem, si la dernière fois date de plus d'un an</span><b className="text-orange">−3</b></li>
          <li className="flex justify-between gap-3"><span>Découvrir un film ailleurs (première écoute)</span><b className="text-jaune">0</b></li>
        </ul>
        <div className="mt-2 text-[13px] leading-snug text-doux">Les films que tu as le plus intérêt à aimer, d'après tes notes Letterboxd, valent 10. Les autres descendent jusqu'à 3. Tout vient de ton journal Letterboxd. Une saison de série terminée vaut 1 point par heure. Découvrir un film ne coûte jamais rien, où que tu le regardes. Revoir ailleurs que sur disque un film déjà vu te coûte 5 pts (3 si la dernière fois date de plus d'un an). Une sortie en salle ne coûte jamais de points, et certains spéciaux la font monter à 25 ou 30. Seuls les 30 derniers jours comptent pour les pertes.</div>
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
