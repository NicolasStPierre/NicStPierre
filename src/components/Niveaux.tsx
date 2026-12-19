import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Title } from "@/components/Ui";
import { NIVEAUX, type Jeu } from "@/lib/jeu";

/** Tous les paliers : ceux franchis, celui en cours avec sa barre, ceux qui restent. */
export function Niveaux({ jeu }: { jeu: Jeu }) {
  const { points, niveau } = jeu;
  const pct = niveau.suivant === null ? 100 : Math.round(((points - niveau.min) / (niveau.suivant - niveau.min)) * 100);
  return (
    <>
      <div className="flex items-center px-5 lg:px-0 py-3"><Logo /></div>
      <Title>Niveaux</Title>
      <div className="mx-5 lg:mx-0 mt-4 flex items-baseline gap-2"><span className="font-display text-[72px] leading-none">{points}</span><span className="text-xl font-semibold">points</span></div>
      <ol className="mx-5 lg:mx-0 m-0 mt-4 flex list-none flex-col gap-2.5 p-0">
        {NIVEAUX.map((x, i) => {
          const n = i + 1, fait = n < niveau.n, actuel = n === niveau.n, suivant = NIVEAUX[i + 1]?.min ?? null;
          return (
            <li key={x.nom} aria-current={actuel ? "step" : undefined} className={`flex flex-col gap-2 rounded-3xl p-5 ${actuel ? "bg-orange text-encre" : fait ? "bg-jaune text-encre" : "bg-carte"}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="text-[13px] font-bold uppercase tracking-[.1em]">Niveau {n}{actuel ? " · tu es ici" : fait ? " · franchi" : ""}</div>
                <div className={`text-sm font-semibold ${fait || actuel ? "" : "text-doux"}`}>{x.min} pts</div>
              </div>
              <div className={`font-display text-[32px] uppercase leading-none ${fait || actuel ? "" : "text-clair"}`}>{x.nom}</div>
              {actuel && (
                <>
                  <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-3 overflow-hidden rounded-full bg-encre/25"><div className="h-full rounded-full bg-encre" style={{ width: `${pct}%` }} /></div>
                  <div className="text-[15px] font-medium">{suivant === null ? "Niveau maximum." : `Encore ${suivant - points} pts pour le niveau ${n + 1}.`}</div>
                </>
              )}
              {!fait && !actuel && <div className="text-sm text-doux">Encore {x.min - points} pts.</div>}
            </li>
          );
        })}
      </ol>
      <Link href="/stats#points" className="mx-5 lg:mx-0 mt-4 flex min-h-12 items-center justify-center rounded-full border-2 border-trait text-base font-semibold">Voir le barème des points</Link>
      <Footer />
    </>
  );
}
