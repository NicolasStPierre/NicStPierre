import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { BackHeader, BtnGhost, BtnPrimary } from "@/components/Ui";
import { duree, etoiles, nombre } from "@/lib/format";
import { getWish } from "@/lib/data";
import { scoreFr, verdict } from "@/lib/scoring";

function Critere({ n, titre, valeur, texte }: { n: number; titre: string; valeur: number | null; texte: string }) {
  return (
    <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-2.5 rounded-[22px] bg-carte p-[18px]">
      <div className="flex items-baseline justify-between">
        <span className="text-lg font-semibold">{n}. {titre}</span>
        <span className="font-display text-[28px] leading-none">{valeur === null ? "—" : `${valeur} / 10`}</span>
      </div>
      <div className="h-2.5 rounded-md bg-trait"><div className="h-2.5 rounded-md bg-orange" style={{ width: `${(valeur ?? 0) * 10}%` }} /></div>
      <div className="text-[15px] leading-snug text-clair">{texte}</div>
    </div>
  );
}

export default async function Film({ params }: { params: Promise<{ id: string }> }) {
  const w = await getWish((await params).id);
  if (!w) notFound();
  const v = verdict(w);
  const vu = w.opinion !== null;
  const ligne = v.key === "see"
    ? "Pas encore vu : seuls tes goûts et la rejouabilité comptent. Regarde-le avant d'acheter."
    : v.key === "go" ? "Tu l'as adoré, il ressemble à ce que tu aimes et il se revoit bien."
    : v.key === "maybe" ? "Un bon candidat, à prendre si l'occasion se présente."
    : "Un bon candidat, mais rien ne presse.";
  let n = 1;
  return (
    <>
      <BackHeader href="/wishlist" label="Wishlist" ariaLabel="Retour à la wishlist" />
      <div className="lg:mt-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-12">
      <div className="mx-5 lg:mx-0 mt-1.5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
        <Poster title={w.title} accent={w.accent} posterPath={w.posterPath} priority className="w-[72%] lg:w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />
        <h1 className="m-0 text-center text-[15px] font-semibold text-clair">{[w.director, w.year || null, w.runtime ? duree(w.runtime) : null, w.genre || null].filter(Boolean).join(" · ")}</h1>
      </div>

      <div>
      <div className="mx-5 lg:mx-0 mt-4 lg:mt-0 flex flex-col gap-2 rounded-[28px] bg-jaune p-[22px] text-encre">
        <div className="text-[13px] font-bold uppercase tracking-[.1em]">Vaut-il l'achat ?</div>
        <div className="font-display text-[52px] uppercase leading-none">{v.label}</div>
        <div className="flex items-baseline gap-2"><span className="font-display text-[56px] leading-none">{scoreFr(v.n)}</span><span className="text-base font-semibold">sur 10</span></div>
        <div className="text-[15px] leading-snug">{ligne}</div>
      </div>

      <h2 className="mx-5 lg:mx-0 mt-7 mb-0 text-xl font-semibold">Comment il y arrive</h2>
      <div className="mt-3" />
      <Critere n={n++} titre="Tes goûts" valeur={w.tastes} texte={w.tastesNote} />
      {vu ? (
        <Critere n={n++} titre="Ton avis" valeur={w.opinion} texte={`Ta note Letterboxd : ${etoiles(w.rating ?? 0)} (${nombre(w.rating ?? 0, 1)} sur 5).`} />
      ) : (
        <div className="mx-5 lg:mx-0 mt-2.5 flex flex-col gap-2 rounded-[22px] bg-carte p-[18px]">
          <div className="text-lg font-semibold">Ton avis</div>
          <div className="text-[15px] leading-snug text-clair">Pas encore vu. Ce critère ne compte pas dans l'indice.</div>
        </div>
      )}
      <Critere n={n++} titre="Rejouabilité" valeur={w.replay} texte={w.replayNote} />

      <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-2.5">
        <BtnPrimary href="/ajouter">Je l'ai acheté : scanner le disque</BtnPrimary>
        <BtnGhost href="/wishlist">Retour à la wishlist</BtnGhost>
      </div>
      </div>
      </div>
      <Footer />
    </>
  );
}
