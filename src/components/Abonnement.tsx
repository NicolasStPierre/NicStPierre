"use client";
import { useState } from "react";
import { dollars, nombre } from "@/lib/format";
import { FILMS_PAR_SEMAINE } from "@/lib/stats";

const SEM_PAR_MOIS = 4.345;
const AJOUTS = [10, 25, 50];

interface Props { netflix: number; parMois: number; rythme: number; prixFilm: number; revente: number; semaines: number; lecteur: number }

/** Façon page « abonnement » : Netflix, ta collection, et ta collection agrandie. Chaque film acheté allonge le temps sans abonnement. */
export function Abonnement({ netflix, parMois, rythme, prixFilm, revente, semaines, lecteur }: Props) {
  const [ajout, setAjout] = useState(25);
  const parFilm = (m: number) => (rythme > 0 ? dollars(m / rythme) : "—");
  const ecart = netflix - parMois;
  // Projection : chaque film acheté ajoute 1/3 de semaine de stock. Les dollars de Netflix évités paient le disque.
  const mois = semaines / SEM_PAR_MOIS, moisPlus = ajout / FILMS_PAR_SEMAINE / SEM_PAR_MOIS;
  const brut = ajout * prixFilm, net = ajout * (prixFilm - revente), evite = moisPlus * netflix;
  const rentabilise = netflix > 0 ? net / netflix : 0; // mois de Netflix qu'il faut éviter pour payer ces disques (revente comprise)
  const cartes = [
    { nom: "Netflix", prix: netflix, sous: "Sans fin, mais rien à toi", fond: "bg-carte", texte: "text-white", doux: "text-doux" },
    { nom: "Ta collection", prix: parMois, sous: ecart > 0 ? `Tu gardes ${dollars(ecart)} par mois` : "Plus cher que Netflix pour l'instant", fond: "bg-jaune", texte: "text-encre", doux: "text-encre/75" },
  ];

  return (
    <section aria-label="Abonnement">
      <h2 className="mx-5 lg:mx-0 mt-4 mb-1 text-[22px] font-semibold">Ton abonnement</h2>
      <div className="mx-5 lg:mx-0 mb-3 text-[15px] leading-snug text-doux">Ce que te coûte chaque mois de cinéma, et ce que chaque film acheté change.</div>
      <div className="mx-5 lg:mx-0 grid grid-cols-2 gap-2.5">
        {cartes.map((c) => (
          <div key={c.nom} className={`flex flex-col gap-1 rounded-3xl p-4 ${c.fond} ${c.texte}`}>
            <div className="text-[13px] font-bold uppercase tracking-[.1em]">{c.nom}</div>
            <div className="font-display text-[44px] leading-none">{dollars(c.prix)}</div>
            <div className={`text-[13px] ${c.doux}`}>par mois</div>
            <div className="mt-1 text-base font-semibold">{parFilm(c.prix)} <span className={`text-[13px] font-normal ${c.doux}`}>par film regardé</span></div>
            <div className={`text-[13px] leading-snug ${c.doux}`}>{c.sous}</div>
          </div>
        ))}
      </div>
      <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-3 rounded-[28px] bg-bleu p-5 text-encre">
        <div className="flex items-center justify-between gap-3">
          <div className="text-[13px] font-bold uppercase tracking-[.1em]">Si tu ajoutes des films</div>
          <div role="group" aria-label="Films à ajouter" className="flex gap-1.5">
            {AJOUTS.map((n) => (
              <button key={n} aria-pressed={ajout === n} onClick={() => setAjout(n)} className={`min-h-9 rounded-full border-2 border-encre px-3 text-sm font-bold ${ajout === n ? "bg-encre text-bleu" : "bg-transparent text-encre"}`}>+{n}</button>
            ))}
          </div>
        </div>
        <div className="flex items-baseline gap-2"><span className="font-display text-[72px] leading-none">+{nombre(Math.round(moisPlus * 10) / 10, 1)}</span><span className="text-xl font-semibold">mois sans Netflix</span></div>
        <div className="text-[15px] font-medium leading-snug">{ajout} films à {dollars(prixFilm)} = {dollars(brut)}, ou {dollars(net)} une fois revendus. Netflix évité : {dollars(evite)}.</div>
        <div className="text-[13px] font-medium leading-snug">{mois >= 1 ? `Avec ta collection actuelle, tu tiens ${nombre(Math.round(mois * 10) / 10, 1)} mois. Avec ces ajouts : ${nombre(Math.round((mois + moisPlus) * 10) / 10, 1)} mois. ` : ""}{rentabilise > 0 ? `Les disques sont payés après ${nombre(Math.round(rentabilise * 10) / 10, 1)} mois de Netflix évités.` : ""}{lecteur > 0 ? ` Le lecteur (${dollars(lecteur)} par mois) est déjà dans ton coût mensuel.` : ""}</div>
      </div>
    </section>
  );
}
