import { notFound, redirect } from "next/navigation";
import { AjouterFilms } from "@/components/AjouterFilms";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { BackHeader, BtnGhost, Row } from "@/components/Ui";
import { dateFr, dollars, duree, etoiles, nombre } from "@/lib/format";
import { RatioEditor } from "@/components/RatioEditor";
import Link from "next/link";
import { ReglerCoffret } from "@/components/ReglerCoffret";
import { getDisc } from "@/lib/data";
import { nbFilms } from "@/lib/stats";
import { estInvite } from "@/lib/profil";

export default async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const d = await getDisc((await params).id);
  if (!d) notFound();
  if (d.compilation.length === 0) redirect(`/film/${d.filmId}`); // un disque, un film : tout est sur la fiche du film
  const invite = await estInvite();
  const coffret = d.compilation.length > 0;
  const nom = d.boxTitle ?? d.title;
  // films du disque, dans l'ordre ; le film principal n'en est pas un quand il ne fait que nommer le coffret
  const contenu = [...(d.mainIsBox ? [] : [{ filmId: d.filmId, title: d.title, year: d.year, runtime: d.runtime, posterPath: d.posterPath ?? null, seen: d.seen }]), ...d.compilation];
  return (
    <>
      <BackHeader href="/" ariaLabel="Retour à l'accueil">
        <h1 className="m-0 truncate px-2 text-[13px] font-semibold uppercase tracking-[.1em] text-doux">{nom}</h1>
      </BackHeader>

      <div className="lg:mt-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-12">
      <div className="mx-5 lg:mx-0 mt-1.5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
        <Poster title={d.title} accent={d.accent} posterPath={d.posterPath} priority className="w-[72%] lg:w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="text-[15px] font-semibold text-clair">{[d.director, d.year || null, d.runtime ? duree(d.runtime) : null].filter(Boolean).join(" · ")}</div>
          {invite || coffret ? null : d.rating !== null ? (
            <>
              <div className="flex items-center gap-3">
                <span className="text-[28px] leading-none tracking-[.05em]">{etoiles(d.rating)}</span>
                <span className="font-display text-[28px] leading-none">{nombre(d.rating, 1)}</span>
              </div>
              <div className="text-sm text-doux">Ta note sur Letterboxd.{d.watched ? ` Vu le ${dateFr(d.watched)}.` : ""}</div>
            </>
          ) : (
            <div className="text-sm text-doux">{d.seen ? (d.watched ? `Vu le ${dateFr(d.watched)}.` : "Vu sur Letterboxd, sans note ni date.") : "Pas encore vu sur Letterboxd."}</div>
          )}
        </div>
      </div>

      <div>
      <div className="mx-5 lg:mx-0 mt-3.5 lg:mt-0 flex flex-col gap-2 rounded-3xl bg-carte p-5">
        <div className="text-lg font-semibold">{coffret ? "À propos du coffret" : "Synopsis"}</div>
        <div className="text-base leading-normal text-clair">{d.synopsis ?? "Le synopsis arrivera avec les données TMDB."}</div>
        {!coffret && <Link href={`/film/${d.filmId}`} className="mt-1 flex min-h-11 items-center justify-center rounded-xl bg-white text-[15px] font-bold text-encre">Voir la fiche du film</Link>}
      </div>

      {coffret && (
        <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3 rounded-3xl bg-carte p-5">
          <div className="text-lg font-semibold">Contenu du disque · {nbFilms(d)} films</div>
          {contenu.map((c) => (
            <Link key={c.filmId} href={`/film/${c.filmId}`} className="flex items-center gap-3 rounded-2xl">
              <Poster title={c.title} accent={d.accent} posterPath={c.posterPath} sizes="48px" className="w-12 flex-none rounded-lg" />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold leading-tight">{c.title}</div>
                <div className="text-[13px] text-doux">{[c.year || null, c.runtime ? duree(c.runtime) : null].filter(Boolean).join(" · ")}</div>
              </div>
              {!invite && <span className={`flex-none rounded-full px-2.5 py-1 text-xs font-bold ${c.seen ? "bg-white text-encre" : "bg-orange text-encre"}`}>{c.seen ? "Vu" : "À voir"}</span>}
            </Link>
          ))}
        </div>
      )}

      <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3.5 rounded-3xl bg-carte p-5">
        <div className="text-lg font-semibold">Sur ce disque</div>
        <Row k="Format" v={d.format} />
        <Row k="Ratio" v={invite ? (d.ratio || "Non renseigné") : <RatioEditor discId={d.id} ratio={d.ratio} />} />
        <Row k="HDR" v={d.hdr || "Non renseigné"} />
        <Row k="Son" v={d.sound || "Non renseigné"} />
        <Row k="Sous-titres" v={d.subs || "Non renseigné"} />
        <Row k="Région" v={d.region || "Non renseigné"} />
        <Row k="Bonus" v={d.bonus || "Non renseigné"} />
      </div>

      {!invite && coffret && <div className="mx-5 lg:mx-0 mt-3"><ReglerCoffret discId={d.id} boxTitle={d.boxTitle ?? ""} mainIsBox={d.mainIsBox} titrePrincipal={d.title} /></div>}

      {!invite && <div className="mx-5 lg:mx-0 mt-3"><AjouterFilms discId={d.id} existants={d.compilation.map((c) => ({ filmId: c.filmId, title: c.title, year: c.year }))} /></div>}

      {!invite && <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3.5 rounded-3xl bg-carte p-5">
        <div className="text-lg font-semibold">Ta copie</div>
        <Row k="Acheté le" v={dateFr(d.purchased)} />
        <Row k="Prix payé" v={d.priceKnown ? dollars(d.price) : "Non renseigné"} />
      </div>}

      </div>
      </div>

      <div className="mx-5 lg:mx-0 mt-5"><BtnGhost href="/">Retour à l'accueil</BtnGhost></div>
      <Footer invite={invite} />
    </>
  );
}
