import { notFound } from "next/navigation";
import { AjouterFilms } from "@/components/AjouterFilms";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { BackHeader, BtnGhost, Row } from "@/components/Ui";
import { dateFr, dollars, duree, etoiles, nombre } from "@/lib/format";
import { RatioEditor } from "@/components/RatioEditor";
import { getDisc, getDiscs } from "@/lib/data";
import { indexRejouabilite } from "@/lib/replay-index";
import { estInvite } from "@/lib/profil";

export default async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const d = await getDisc((await params).id);
  if (!d) notFound();
  const invite = await estInvite();
  const ir = invite ? null : indexRejouabilite(d, await getDiscs());
  return (
    <>
      <BackHeader href="/" ariaLabel="Retour à l'accueil">
        <h1 className="m-0 truncate px-2 text-[13px] font-semibold uppercase tracking-[.1em] text-doux">{d.title}</h1>
      </BackHeader>

      <div className="lg:mt-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-12">
      <div className="mx-5 lg:mx-0 mt-1.5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
        <Poster title={d.title} accent={d.accent} posterPath={d.posterPath} priority className="w-[72%] lg:w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="text-[15px] font-semibold text-clair">{[d.director, d.year || null, d.runtime ? duree(d.runtime) : null].filter(Boolean).join(" · ")}</div>
          {invite ? null : d.rating !== null ? (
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
        <div className="text-lg font-semibold">Synopsis</div>
        <div className="text-base leading-normal text-clair">{d.synopsis ?? "Le synopsis arrivera avec les données TMDB."}</div>
      </div>

      {ir && (
        <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3 rounded-3xl bg-carte p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-lg font-semibold">Rejouabilité</div>
            <div><span className="font-display text-[40px] leading-none">{nombre(ir.IR, 1)}</span><span className="text-sm text-doux"> sur 10</span></div>
          </div>
          <div className="text-[15px] leading-snug text-clair">À peu près {nombre(ir.estimatedWatches, 1)} visionnements sur la vie du disque.</div>
          {([["Attachement", ir.breakdown.A], ["Qualité", ir.breakdown.D], ["Facile à partager", ir.breakdown.S], ["Durée", ir.breakdown.C]] as const).map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm"><span className="text-doux">{k}</span><span className="font-semibold">{nombre(v, 1)}</span></div>
              <div className="h-2 rounded-md bg-trait"><div className="h-2 rounded-md bg-orange" style={{ width: `${v * 10}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      {d.compilation.length > 0 && (
        <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3 rounded-3xl bg-carte p-5">
          <div className="text-lg font-semibold">Contenu du disque · {d.compilation.length + 1} films</div>
          {d.compilation.map((c) => (
            <div key={c.filmId} className="flex items-center gap-3">
              <Poster title={c.title} accent={d.accent} posterPath={c.posterPath} sizes="48px" className="w-12 flex-none rounded-lg" />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold leading-tight">{c.title}</div>
                <div className="text-[13px] text-doux">{[c.year || null, c.runtime ? duree(c.runtime) : null].filter(Boolean).join(" · ")}</div>
              </div>
              {!invite && <span className={`flex-none rounded-full px-2.5 py-1 text-xs font-bold ${c.seen ? "bg-white text-encre" : "bg-orange text-encre"}`}>{c.seen ? "Vu" : "À voir"}</span>}
            </div>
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
