import Link from "next/link";
import { Decompte } from "@/components/Decompte";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { CorpsSaga, Prix } from "@/components/Promos";
import { BackHeader } from "@/components/Ui";
import type { Offre, Promo, Teinte } from "@/lib/jeu";
import { accroche, pourquoi, type Special } from "@/lib/speciaux";

const FOND: Record<Teinte, string> = { O: "bg-orange", Y: "bg-jaune", B: "bg-bleu" };
const TEINTE: Record<Special["portee"], Teinte> = { evenement: "O", jour: "Y", "3j": "B", "2s": "B", mois: "O" };
const TYPE: Record<Special["portee"], string> = { jour: "Promo du jour", evenement: "Événement", "3j": "3 jours", "2s": "2 semaines", mois: "Le mois" };
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MAX = 60; // une promo qui touche toute la collection (×1,5…) : les 60 qui rapportent le plus

/** Une promo, en entier : l'en-tête de sa bande, puis tous les films qu'elle touche, comme la page « Tous les films ». */
export function PromoDetail({ special: s, bande, films }: { special: Special; bande: Promo | null; films: Offre[] }) {
  const teinte = bande?.teinte ?? TEINTE[s.portee];
  const nb = films.length;
  const montres = films.slice(0, MAX);
  const marathon = !!bande?.saga;
  return (
    <>
      <BackHeader href="/" label="Promo" ariaLabel="Retour à l'accueil" />
      <section className={`mx-5 rounded-[28px] p-[22px] text-encre lg:mx-0 lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-8 lg:px-9 lg:py-8 ${FOND[teinte]}`}>
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-encre px-[11px] py-[5px] text-[11px] font-extrabold uppercase tracking-[.08em] text-white">
            {marathon ? "Marathon" : TYPE[s.portee]} · <Decompte fin={s.fin} secours={`jusqu'au ${Number(s.fin.slice(8))} ${MOIS[Number(s.fin.slice(5, 7)) - 1]}`} />
          </span>
          <h1 className="m-0 mt-3.5 font-display text-[42px] font-normal uppercase leading-none lg:text-[80px]">{s.titre}</h1>
          <p className="m-0 mt-2 text-[15px] font-semibold lg:text-[19px]">{s.desc}</p>
        </div>
        <div className="mt-4 font-display text-[56px] uppercase leading-none lg:mt-0 lg:text-right lg:text-[72px]">{bande?.accroche ?? accroche(s)}</div>
        {marathon && bande?.saga && <div className="lg:col-span-2"><CorpsSaga nom={bande.saga.nom} cagnotte={bande.saga.cagnotte} etapes={bande.saga.etapes} /></div>}
      </section>

      {!marathon && (
        nb > 0 ? (
          <div className="mx-5 lg:mx-0">
            <h2 className="m-0 mt-7 text-[22px] font-bold lg:font-display lg:text-[40px] lg:font-normal lg:uppercase">{nb > MAX ? `Les ${MAX} qui rapportent le plus` : `${nb} film${nb > 1 ? "s" : ""} · du plus payant au moins payant`}</h2>
            <p className="m-0 mt-1 text-[13px] text-doux lg:text-base">{bande?.pourquoi ?? pourquoi(s, nb)} Le prix est ce que chaque film vaut aujourd'hui, toutes les promos du jour comprises.</p>
            <div className="mt-3 grid grid-cols-3 gap-3 lg:grid-cols-6 lg:gap-4">
              {montres.map((f) => (
                <Link key={f.filmId} href={`/film/${f.filmId}`} aria-label={`${f.titre}, ${f.points} points`} className="relative block">
                  <Poster title={f.titre} accent={f.accent} posterPath={f.posterPath} sizes="(max-width: 1024px) 30vw, 200px" className="w-full rounded-xl" />
                  <Prix dedans pts={f.points} avant={f.base} ton="fond" etroit />
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-5 mt-5 rounded-3xl bg-carte p-5 text-base leading-snug lg:mx-0">
            Cette promo ne vise pas un film en particulier : elle s'applique à ce que tu regardes aujourd'hui.
            {s.effets.some((e) => e.t === "cinema") && <> Les films à l'affiche sont sur <Link href="/#affiche" className="font-semibold underline">l'accueil</Link>.</>}
          </div>
        )
      )}
      <Footer />
    </>
  );
}
