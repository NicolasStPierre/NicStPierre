"use client";
import { Abonnement } from "@/components/Abonnement";
import { Progression } from "@/components/Points";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Title } from "@/components/Ui";
import { dollars, nombre } from "@/lib/format";
import type { Jeu } from "@/lib/jeu";
import { FILMS_PAR_SEMAINE } from "@/lib/stats";

const SEM_PAR_MOIS = 4.345;

interface Props { stock: { films: number; series?: number; heures: number; semaines: number }; depense: number; nbDisques: number; nbSeries?: number; cout: { prix: number; revente: number; vues: number; parVisionnement: number; rythme: number; lecteur: number; parMois: number }; netflix: number; jeu: Jeu }

export function Stats({ stock, depense, nbDisques, nbSeries = 0, cout, netflix, jeu }: Props) {
  const mois = stock.semaines / SEM_PAR_MOIS; // le stock couvre combien de mois sans Netflix
  const moisArrondi = Math.round(mois * 10) / 10;
  const cases = Math.min(26, stock.semaines);

  return (
    <>
      <div className="flex items-center px-5 lg:px-0 py-3"><Logo /></div>
      <Title>Ton stock</Title>
      <div className="lg:mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10">
      <div>
      <Abonnement netflix={netflix} parMois={cout.parMois} rythme={cout.rythme} prixFilm={cout.prix} revente={cout.revente} semaines={stock.semaines} lecteur={cout.lecteur} />
      <div className="mx-5 lg:mx-0 mt-8 flex flex-col gap-1.5 rounded-[28px] bg-jaune p-6 text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Films à voir chez toi</div>
        <div className="flex items-baseline gap-2.5"><span className="font-display text-[120px] leading-none">{stock.semaines}</span><span className="text-[26px] font-semibold">{stock.semaines > 1 ? "semaines" : "semaine"}</span></div>
        <div className="text-[17px] font-semibold">{stock.films} film{stock.films > 1 ? "s" : ""}{nbSeries > 0 ? ` · ${nbSeries} série${nbSeries > 1 ? "s" : ""}` : ""} · {stock.heures} h de contenu</div>
      </div>

      <h2 className="mx-5 lg:mx-0 mt-8 mb-3 text-[22px] font-semibold">Ce que ça te coûte</h2>
      <div className="mx-5 lg:mx-0 flex flex-col gap-1 rounded-[28px] bg-bleu p-[22px] text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Regarder tes films sur disque</div>
        <div className="flex items-baseline gap-2.5"><span className="font-display text-[80px] leading-none">{dollars(cout.parMois)}</span><span className="text-xl font-semibold">par mois</span></div>
        <div className="text-[15px] font-medium">Soit {dollars(cout.parMois * 12)} par année</div>
        <div className="mt-1 text-[13px] font-medium leading-snug">{nombre(Math.round(cout.rythme * 10) / 10)} film{cout.rythme >= 2 ? "s" : ""} par mois × {dollars(cout.parVisionnement)} par visionnement ({dollars(cout.prix)} par film, moins {dollars(cout.revente)} de revente, étalés sur environ {nombre(Math.round(cout.vues * 10) / 10)} visionnements estimés par film){cout.lecteur > 0 ? ` + ${dollars(cout.lecteur)} pour le lecteur` : ""}</div>
      </div>
      <div className="mx-5 lg:mx-0 mt-2.5 flex items-center justify-between gap-3 rounded-3xl bg-carte p-5">
        <div className="text-base font-semibold leading-snug">Dépensé<br />en tout</div>
        <div className="text-right"><div className="font-display text-5xl leading-none">{dollars(depense)}</div><div className="mt-1 text-[13px] text-doux">pour {nbDisques} disque{nbDisques > 1 ? "s" : ""}{nbSeries > 0 ? ` et ${nbSeries} coffret${nbSeries > 1 ? "s" : ""} de série` : ""}</div></div>
      </div>

      </div>
      <div>
      <h2 className="mx-5 lg:mx-0 mt-8 mb-3 text-[22px] font-semibold">Combien de mois sans Netflix ?</h2>
      <div className={`mx-5 lg:mx-0 flex flex-col gap-1 rounded-[28px] p-6 text-encre ${mois >= 1 ? "bg-bleu" : "bg-orange"}`}>
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Tu peux l'annuler pendant</div>
        <div className="flex items-baseline gap-2.5"><span className="font-display text-[96px] leading-none">{nombre(moisArrondi)}</span><span className="text-[26px] font-semibold">mois</span></div>
        <div className="text-[15px] font-medium leading-snug">{stock.semaines} semaine{stock.semaines > 1 ? "s" : ""} de stock à {FILMS_PAR_SEMAINE} films par semaine{mois < 1 ? ". Pas encore un mois complet." : "."}</div>
      </div>
      <div className="mx-5 lg:mx-0 mt-2.5 flex items-center justify-between gap-3 rounded-3xl bg-carte p-5">
        <div className="text-base font-semibold leading-snug">Tu économises<br /><span className="text-[13px] font-normal text-doux">Netflix à {nombre(netflix)} $ par mois</span></div>
        <div className="font-display text-[64px] leading-none">{dollars(moisArrondi * netflix)}</div>
      </div>
      <div role="img" aria-label={`${stock.semaines} semaines de stock`} className="mx-5 lg:mx-0 mt-3 flex flex-wrap gap-1">
        {Array.from({ length: cases }, (_, i) => (
          <div key={i} className="h-7 flex-none rounded-md bg-bleu" style={{ width: "calc((100% - 25 * 4px) / 26)", marginRight: Math.floor((i + 1) / SEM_PAR_MOIS) > Math.floor(i / SEM_PAR_MOIS) ? 6 : 0 }} />
        ))}
      </div>
      <div className="mx-5 lg:mx-0 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-doux">
        <span>1 case = 1 semaine</span>
        <span>Un petit espace = un mois de plus</span>
        {stock.semaines > cases && <span>Seulement les 26 premières semaines sont dessinées</span>}
      </div>
      <Progression jeu={jeu} />
      </div>
      </div>
      <Footer />
    </>
  );
}
