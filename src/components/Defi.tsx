import Link from "next/link";
import { Poster } from "@/components/Poster";
import { lien } from "@/lib/suggest";
import type { Jeu } from "@/lib/jeu";

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/** Défi de la semaine : combien de films de l'étagère sont passés dans le lecteur, la série en cours et le disque qui attend le plus. */
export function Defi({ jeu }: { jeu: Jeu }) {
  const { semaine, objectif, serie, aVoir, attenteJours, niveau } = jeu;
  const reussi = semaine >= objectif;
  const restant = Math.max(0, objectif - semaine);
  const message = reussi
    ? "Défi réussi. Netflix peut attendre."
    : semaine === 0
      ? serie > 0 ? `Pas encore de film cette semaine. Ta série de ${pluriel(serie, "semaine")} tient jusqu'à dimanche.` : "Lance un disque pour démarrer ta série."
      : `Encore ${pluriel(restant, "film")} sur disque pour réussir la semaine.`;

  return (
    <section aria-label="Défi de la semaine" className="mx-5 lg:mx-0 mt-5 flex flex-col gap-4 rounded-3xl bg-carte p-5 lg:flex-row lg:items-center lg:gap-8 lg:p-7">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-[13px] font-bold uppercase tracking-[.1em] text-doux">Défi de la semaine</div>
          <Link href="/stats#progression" className="flex-none rounded-full bg-fond px-3 py-1 text-xs font-bold text-clair">Niv. {niveau.n} · {niveau.nom}</Link>
        </div>
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-[56px] leading-none">{semaine}<span className="text-doux"> / {objectif}</span></span>
          <span className="text-lg font-semibold">film{objectif > 1 ? "s" : ""} sur disque</span>
        </div>
        <div role="img" aria-label={`${semaine} film${semaine > 1 ? "s" : ""} sur ${objectif} cette semaine`} className="flex gap-1.5">
          {Array.from({ length: objectif }, (_, i) => (
            <div key={i} className={`h-3 flex-1 rounded-full ${i < semaine ? "bg-jaune" : "bg-trait"}`} />
          ))}
        </div>
        <div className="text-[15px] font-medium leading-snug text-clair">{message}</div>
        {serie > 0 && <div className="text-sm font-semibold text-jaune">Série : {pluriel(serie, "semaine")} d'affilée</div>}
      </div>

      {aVoir && !reussi && (
        <Link href={lien(aVoir)} className="flex items-center gap-3.5 rounded-[20px] bg-fond p-3 lg:w-[360px] lg:flex-none">
          <Poster title={aVoir.title} accent={aVoir.accent} posterPath={aVoir.posterPath} sizes="64px" className="w-16 flex-none rounded-[10px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="text-xs font-bold uppercase tracking-[.1em] text-doux">Il attend depuis le plus longtemps</div>
            <div className="text-lg font-semibold leading-tight">{aVoir.title}</div>
            <div className="text-sm text-doux">{attenteJours !== null && attenteJours > 30 ? `Sur l'étagère depuis ${attenteJours >= 365 ? pluriel(Math.floor(attenteJours / 365), "an") : pluriel(Math.round(attenteJours / 30), "mois")}` : "Jamais regardé"}</div>
          </div>
        </Link>
      )}
    </section>
  );
}

/** Niveau, étagère vue et badges, pour la page Stats. */
export function Progression({ jeu }: { jeu: Jeu }) {
  const { vus, total, niveau, serie, meilleureSerie, badges } = jeu;
  const depuis = niveau.min, vers = niveau.suivant;
  const pct = vers === null ? 100 : Math.round(((vus - depuis) / (vers - depuis)) * 100);
  const obtenus = badges.filter((b) => b.obtenu).length;

  return (
    <section id="progression" aria-label="Progression" className="scroll-mt-4">
      <h2 className="mx-5 lg:mx-0 mt-8 mb-3 text-[22px] font-semibold">Ta progression</h2>
      <div className="mx-5 lg:mx-0 flex flex-col gap-2 rounded-[28px] bg-orange p-6 text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Niveau {niveau.n}</div>
        <div className="font-display text-[44px] uppercase leading-none">{niveau.nom}</div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="mt-1 h-3 overflow-hidden rounded-full bg-encre/25">
          <div className="h-full rounded-full bg-encre" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-[15px] font-medium">{vers === null ? `${vus} films regardés sur disque. Niveau maximum.` : `${vus} film${vus > 1 ? "s" : ""} sur disque, encore ${vers - vus} pour le niveau suivant.`}</div>
      </div>
      <div className="mx-5 lg:mx-0 mt-2.5 grid grid-cols-3 gap-2.5">
        {[[`${vus} / ${total}`, "films vus"], [String(serie), serie > 1 ? "semaines d'affilée" : "semaine d'affilée"], [String(meilleureSerie), "meilleure série"]].map(([v, l]) => (
          <div key={l} className="flex flex-col gap-1 rounded-3xl bg-carte p-4">
            <div className="font-display text-[34px] leading-none">{v}</div>
            <div className="text-[13px] leading-tight text-doux">{l}</div>
          </div>
        ))}
      </div>
      <div className="mx-5 lg:mx-0 mt-5 mb-2 text-[13px] font-bold uppercase tracking-[.1em] text-doux">Badges · {obtenus} / {badges.length}</div>
      <ul className="mx-5 lg:mx-0 m-0 grid list-none gap-2 p-0 lg:grid-cols-2">
        {badges.map((b) => (
          <li key={b.id} className={`flex items-center gap-3.5 rounded-[20px] p-3.5 ${b.obtenu ? "bg-jaune text-encre" : "bg-carte"}`}>
            <span aria-hidden className={`flex h-11 w-11 flex-none items-center justify-center rounded-full text-xl font-bold ${b.obtenu ? "bg-encre text-jaune" : "bg-fond text-indice"}`}>{b.obtenu ? "✓" : "·"}</span>
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold leading-tight">{b.nom}<span className="sr-only">{b.obtenu ? " (obtenu)" : " (à obtenir)"}</span></div>
              <div className={`text-sm leading-snug ${b.obtenu ? "text-encre/80" : "text-doux"}`}>{b.desc}</div>
            </div>
            {!b.obtenu && b.progres && <span className="flex-none text-sm font-semibold text-doux">{b.progres}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
