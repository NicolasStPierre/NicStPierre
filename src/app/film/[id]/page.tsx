import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Poster } from "@/components/Poster";
import { BackHeader, BtnGhost } from "@/components/Ui";
import { AjouterFilms } from "@/components/AjouterFilms";
import { RatioEditor } from "@/components/RatioEditor";
import { Row } from "@/components/Ui";
import { dateFr, dollars, duree, etoiles, nombre } from "@/lib/format";
import { getDiscs } from "@/lib/data";
import { indexRejouabilite } from "@/lib/replay-index";
import { estInvite } from "@/lib/profil";
import { parFilm } from "@/lib/suggest";

/** Fiche d'un film : un seul exemplaire affiché, même s'il est sur plusieurs disques ou dans un coffret. */
export default async function FicheFilm({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const invite = await estInvite();
  const discs = await getDiscs();
  const tuiles = parFilm(discs);
  const f = tuiles.find((t) => t.filmId === id);
  if (!f) notFound();
  const ir = invite ? null : indexRejouabilite(f, tuiles);
  const copies = f.copies ?? [];

  return (
    <>
      <BackHeader href="/" ariaLabel="Retour à l'accueil">
        <h1 className="m-0 truncate px-2 text-[13px] font-semibold uppercase tracking-[.1em] text-doux">{f.title}</h1>
      </BackHeader>

      <div className="lg:mt-4 lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-12">
        <div className="mx-5 lg:mx-0 mt-1.5 flex flex-col items-center gap-4 lg:sticky lg:top-24">
          <Poster title={f.title} accent={f.accent} posterPath={f.posterPath} priority className="w-[72%] lg:w-full rounded-[18px] shadow-[0_18px_40px_rgba(12,9,16,.45)]" />
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="text-[15px] font-semibold text-clair">{[f.director, f.year || null, f.runtime ? duree(f.runtime) : null].filter(Boolean).join(" · ")}</div>
            {invite ? null : f.rating !== null ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-[28px] leading-none tracking-[.05em]">{etoiles(f.rating)}</span>
                  <span className="font-display text-[28px] leading-none">{nombre(f.rating, 1)}</span>
                </div>
                <div className="text-sm text-doux">Ta note sur Letterboxd.{f.watched ? ` Vu le ${dateFr(f.watched)}.` : ""}</div>
              </>
            ) : (
              <div className="text-sm text-doux">{f.seen ? (f.watched ? `Vu le ${dateFr(f.watched)}.` : "Vu sur Letterboxd, sans note ni date.") : "Pas encore vu sur Letterboxd."}</div>
            )}
          </div>
        </div>

        <div>
          <div className="mx-5 lg:mx-0 mt-3.5 lg:mt-0 flex flex-col gap-2 rounded-3xl bg-carte p-5">
            <div className="text-lg font-semibold">Synopsis</div>
            <div className="text-base leading-normal text-clair">{f.synopsis ?? "Le synopsis arrivera avec les données TMDB."}</div>
          </div>

          {copies.map((c) => {
            const d = discs.find((x) => x.id === c.discId);
            if (!d) return null;
            if (c.boxTitle) {
              return (
                <div key={c.discId} className="mx-5 lg:mx-0 mt-3 flex items-center justify-between gap-3 rounded-3xl bg-carte p-5">
                  <div className="min-w-0">
                    <div className="text-lg font-semibold">{c.format}</div>
                    <div className="text-sm text-doux">Dans le coffret {c.boxTitle} · {c.nbFilms} films</div>
                  </div>
                  <Link href={`/disque/${c.discId}`} className="flex min-h-11 flex-none items-center rounded-full bg-orange px-4 text-sm font-bold text-encre">Voir le coffret</Link>
                </div>
              );
            }
            return (
              <div key={c.discId} className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3.5 rounded-3xl bg-carte p-5">
                <div className="text-lg font-semibold">Le disque</div>
                <Row k="Format" v={d.format} />
                <Row k="Ratio" v={invite ? (d.ratio || "Non renseigné") : <RatioEditor discId={d.id} ratio={d.ratio} />} />
                <Row k="HDR" v={d.hdr || "Non renseigné"} />
                <Row k="Son" v={d.sound || "Non renseigné"} />
                <Row k="Sous-titres" v={d.subs || "Non renseigné"} />
                <Row k="Région" v={d.region || "Non renseigné"} />
                <Row k="Bonus" v={d.bonus || "Non renseigné"} />
                {!invite && <Row k="Acheté le" v={dateFr(d.purchased)} />}
                {!invite && <Row k="Prix payé" v={d.priceKnown ? dollars(d.price) : "Non renseigné"} />}
                {!invite && <div className="mt-1"><AjouterFilms discId={d.id} existants={[]} /></div>}
              </div>
            );
          })}

          {ir && (
            <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-3 rounded-3xl bg-carte p-5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="text-lg font-semibold">Rejouabilité</div>
                <div><span className="font-display text-[40px] leading-none">{nombre(ir.IR, 1)}</span><span className="text-sm text-doux"> sur 10</span></div>
              </div>
              <div className="text-[15px] leading-snug text-clair">À peu près {nombre(ir.estimatedWatches, 1)} visionnements sur la vie du film.</div>
              {([["Attachement", ir.breakdown.A], ["Qualité", ir.breakdown.D], ["Facile à partager", ir.breakdown.S], ["Durée", ir.breakdown.C]] as const).map(([k, v]) => (
                <div key={k} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-sm"><span className="text-doux">{k}</span><span className="font-semibold">{nombre(v, 1)}</span></div>
                  <div className="h-2 rounded-md bg-trait"><div className="h-2 rounded-md bg-orange" style={{ width: `${v * 10}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mx-5 lg:mx-0 mt-5"><BtnGhost href="/">Retour à l'accueil</BtnGhost></div>
      <Footer invite={invite} />
    </>
  );
}
