"use client";
import { useState } from "react";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { Title } from "@/components/Ui";
import { dollars, nombre } from "@/lib/format";
import { SEMAINES_PAR_MOIS } from "@/lib/stats";

interface Props { stock: { films: number; series?: number; heures: number; semaines: number }; depense: number; nbDisques: number; nbSeries?: number; cout: { prix: number; revente: number; vues: number; parVisionnement: number; rythme: number; lecteur: number; parMois: number }; netflix: number }

export function Stats({ stock, depense, nbDisques, nbSeries = 0, cout, netflix }: Props) {
  const [m, setM] = useState(1);
  const need = SEMAINES_PAR_MOIS[m];
  const ok = need <= stock.semaines;
  const gap = stock.semaines - need;
  const margin = gap > 0 ? `+${gap} sem.` : `${gap} sem.`;

  return (
    <>
      <div className="flex items-center px-5 lg:px-0 py-3"><Logo /></div>
      <Title>Ton stock</Title>
      <div className="lg:mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10">
      <div>
      <div className="mx-5 lg:mx-0 mt-4 flex flex-col gap-1.5 rounded-[28px] bg-jaune p-6 text-encre">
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
      <h2 className="mx-5 lg:mx-0 mt-8 mb-3 text-[22px] font-semibold">Et si tu annulais Netflix ?</h2>
      <div role="group" aria-label="Durée de la pause" className="mx-5 lg:mx-0 flex gap-2">
        {["1 mois", "2 mois", "3 mois"].map((label, i) => (
          <button key={label} aria-pressed={m === i} onClick={() => setM(i)} className={`min-h-12 flex-1 rounded-[14px] border-0 text-base font-semibold ${m === i ? "bg-white text-encre" : "bg-carte text-white"}`}>{label}</button>
        ))}
      </div>
      <div className={`mx-5 lg:mx-0 mt-3 flex items-center justify-between gap-3 rounded-3xl p-5 text-encre ${ok ? "bg-bleu" : "bg-orange"}`}>
        <div className="font-display text-[52px] uppercase leading-none">{ok ? "Oui" : "Pas encore"}</div>
        <div className="max-w-[150px] text-right text-base font-semibold leading-snug">{ok ? "Tu as de quoi tenir." : `Il manque ${need - stock.semaines} semaine${need - stock.semaines > 1 ? "s" : ""} de films.`}</div>
      </div>
      <div className="mx-5 lg:mx-0 mt-2.5 flex items-center justify-between gap-3 rounded-3xl bg-carte p-5">
        <div className="text-base font-semibold leading-snug">Tu économises<br /><span className="text-[13px] font-normal text-doux">Netflix à {nombre(netflix)} $ par mois</span></div>
        <div className="font-display text-[64px] leading-none">{dollars((m + 1) * netflix)}</div>
      </div>
      <div role="img" aria-label="Semaines couvertes" className="mx-5 lg:mx-0 mt-3 flex gap-1">
        {Array.from({ length: 13 }, (_, i) => {
          const c = i < need ? (i < stock.semaines ? "#3f88c5" : "#ff7a33") : "transparent";
          return <div key={i} className="h-9 flex-1 rounded-md border-2" style={{ background: c, borderColor: i < need ? c : "#4d494f" }} />;
        })}
      </div>
      <div className="mx-5 lg:mx-0 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-doux">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-bleu" />Couvert</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-orange" />Il manque</span>
        <span>1 case = 1 semaine</span>
      </div>
      <div className="mx-5 lg:mx-0 mt-3.5 flex gap-2.5">
        {[[`${need} sem.`, "à couvrir"], [`${stock.semaines} sem.`, "en stock"], [margin, "de marge"]].map(([v, l]) => (
          <div key={l} className="flex-1 rounded-[20px] bg-carte p-4"><div className="whitespace-nowrap font-display text-[30px] leading-none">{v}</div><div className="mt-1.5 text-[13px] text-doux">{l}</div></div>
        ))}
      </div>
      </div>
      </div>
      <Footer />
    </>
  );
}
