import { notFound } from "next/navigation";
import { AffichePleine, Etat, FicheTete, Genre, Hero16x9, Section } from "@/components/Fiche";
import { Footer } from "@/components/Footer";
import { BackHeader, BtnPrimary } from "@/components/Ui";
import { duree, etoiles, nombre } from "@/lib/format";
import { getWish } from "@/lib/data";
import { scoreFr, verdict } from "@/lib/scoring";

function Critere({ n, titre, valeur, texte }: { n: number; titre: string; valeur: number | null; texte: string }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[22px] bg-carte p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-lg font-semibold">{n}. {titre}</span>
        <span className="font-display text-[28px] leading-none">{valeur === null ? "—" : `${nombre(valeur, 1)} / 10`}</span>
      </div>
      {valeur !== null && <div className="h-1.5 rounded-md bg-trait"><div className="h-1.5 rounded-md bg-orange" style={{ width: `${Math.min(100, valeur * 10)}%` }} /></div>}
      <p className="m-0 text-[15px] leading-snug text-clair">{texte}</p>
    </div>
  );
}

export default async function FicheWishlist({ params }: { params: Promise<{ id: string }> }) {
  const w = await getWish((await params).id);
  if (!w) notFound();
  const v = verdict(w);
  const vu = w.opinion !== null;
  const ligne = v.key === "see"
    ? "Pas encore vu : seuls tes goûts et la rejouabilité comptent. Regarde-le avant d'acheter."
    : v.key === "go" ? "Tu l'as adoré, il ressemble à ce que tu aimes et il se revoit bien."
    : v.key === "maybe" ? "Un bon candidat, à prendre si l'occasion se présente."
    : "Un bon candidat, mais rien ne presse.";
  const genres = w.genres?.length ? w.genres : w.genre ? [w.genre] : [];

  return (
    <>
      <BackHeader href="/wishlist" label="Wishlist" ariaLabel="Retour à la wishlist" />
      <FicheTete
        titre={w.title}
        poster={<AffichePleine titre={w.title} accent={w.accent} posterPath={w.posterPath} />}
        hero={<Hero16x9 titre={w.title} accent={w.accent} backdropPath={w.backdropPath} logoPath={w.logoPath} />}
        meta={[w.director, w.year || null, w.runtime ? duree(w.runtime) : null].filter(Boolean).join(" · ")}
        puces={<>{genres.slice(0, 3).map((g) => <Genre key={g}>{g}</Genre>)}<Etat ton="jaune">Wishlist</Etat></>}
        lateral={
          <section className="flex flex-col rounded-[28px] bg-jaune p-[22px] text-encre">
            <div className="text-[13px] font-bold uppercase tracking-[.1em]">Vaut-il l'achat ?</div>
            <div className="mt-3.5 font-display text-[52px] uppercase leading-[1.1]">{v.label}</div>
            <div className="mt-2.5 flex items-baseline gap-2"><span className="font-display text-[56px] leading-none">{scoreFr(v.n)}</span><span className="text-base font-bold">sur 10</span></div>
            <div className="mt-3">
              {([["Tes goûts", w.tastes === null ? "—" : nombre(w.tastes, 1)], ["Ton avis", vu ? nombre(w.opinion!, 1) : "pas encore vu"], ["Rejouabilité", w.replay === null ? "—" : nombre(w.replay, 1)]] as const).map(([k, x]) => (
                <div key={k} className="flex justify-between gap-3 border-t border-encre/25 py-[9px] text-[15px]"><span className="font-medium">{k}</span><b className="font-extrabold">{x}</b></div>
              ))}
            </div>
            <p className="m-0 mt-2 text-[15px] leading-snug">{ligne}</p>
          </section>
        }
      >
        <Section titre="Comment il y arrive">
          <div className="grid gap-2.5 lg:grid-cols-3 lg:gap-3">
            <Critere n={1} titre="Tes goûts" valeur={w.tastes} texte={w.tastesNote} />
            {vu
              ? <Critere n={2} titre="Ton avis" valeur={w.opinion} texte={`Ta note Letterboxd : ${etoiles(w.rating ?? 0)} (${nombre(w.rating ?? 0, 1)} sur 5).`} />
              : <Critere n={2} titre="Ton avis" valeur={null} texte="Pas encore vu. Ce critère ne compte pas dans l'indice." />}
            <Critere n={3} titre="Rejouabilité" valeur={w.replay} texte={w.replayNote} />
          </div>
        </Section>
        <div className="mt-6 lg:max-w-[420px]"><BtnPrimary href="/ajouter">Je l'ai acheté : scanner le disque</BtnPrimary></div>
      </FicheTete>
      <Footer />
    </>
  );
}
