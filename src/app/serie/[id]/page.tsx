import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { SerieSaisons } from "@/components/SerieSaisons";
import { BackHeader, BtnGhost, Row } from "@/components/Ui";
import { getSerie } from "@/lib/data";
import { dateFr, dollars, duree } from "@/lib/format";
import { estInvite } from "@/lib/profil";
import { anneesSerie, episodesPossedes, integrale, minutesAVoir, minutesPossedees } from "@/lib/series";

export default async function FicheSerie({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSerie((await params).id);
  if (!s) notFound();
  const invite = await estInvite();
  const nb = s.owned.length;
  return (
    <>
      <BackHeader href="/" ariaLabel="Retour à l'accueil">
        <h1 className="m-0 truncate px-2 text-[13px] font-semibold uppercase tracking-[.1em] text-doux">{s.title}</h1>
      </BackHeader>

      <div className="lg:mt-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-12">
        <div className="mx-5 lg:mx-0 mt-1.5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
          <Poster title={s.title} accent={s.accent} posterPath={s.posterPath} priority className="w-[64%] lg:w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="text-[15px] font-semibold text-clair">{[s.creator, anneesSerie(s)].filter(Boolean).join(" · ")}</div>
            <div className="text-[15px] font-semibold text-clair">{integrale(s) ? `${nb} saisons` : `${nb} saison${nb > 1 ? "s" : ""} sur ${s.seasons.length}`} · {episodesPossedes(s)} épisodes</div>
            <div className="mt-1 inline-flex min-h-9 items-center rounded-full bg-jaune px-4 text-[15px] font-bold text-encre">{Math.round(minutesPossedees(s) / 60)} h de visionnement</div>
          </div>
        </div>

        <div>
          <div className="mx-5 lg:mx-0 mt-4 lg:mt-0 text-base leading-normal text-clair">{s.overview || "Le synopsis arrivera avec les données TMDB."}</div>
          <SerieSaisons serie={s} invite={invite} />

          <div className="mx-5 lg:mx-0 mt-6 flex flex-col gap-3.5 rounded-3xl bg-carte p-5">
            <Row k="Format" v={`${s.format}, ${s.discsCount} disque${s.discsCount > 1 ? "s" : ""}`} />
            <Row k="Contenu du coffret" v={integrale(s) ? "Intégrale" : `Saison${nb > 1 ? "s" : ""} ${s.owned.join(", ")}`} />
            {s.ratio && <Row k="Ratio" v={s.ratio} />}
            {!invite && <Row k="Acheté le" v={dateFr(s.purchased)} />}
            {!invite && <Row k="Prix payé" v={s.priceKnown ? dollars(s.price) : "Non renseigné"} />}
            {!invite && <Row k="Durée vue" v={duree(minutesPossedees(s) - minutesAVoir(s))} />}
          </div>
        </div>
      </div>

      <div className="mx-5 lg:mx-0 mt-5"><BtnGhost href="/">Retour à l'accueil</BtnGhost></div>
      <Footer invite={invite} />
    </>
  );
}
