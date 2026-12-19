import { notFound, redirect } from "next/navigation";
import { AffichePleine, CartePoints, Colonne, Colonnes, Etat, FicheTete, Genre, Hero16x9, LigneDisque, Notes, Section, Synopsis } from "@/components/Fiche";
import { BoutonWishSalle } from "@/components/BoutonWishSalle";
import { Footer } from "@/components/Footer";
import { BackHeader } from "@/components/Ui";
import { dateFr, duree } from "@/lib/format";
import { getDiscs } from "@/lib/data";
import { jourLocal, pointsSalle } from "@/lib/jeu";
import { getJeu } from "@/lib/saga";
import { accentOf } from "@/lib/mappers";
import { estInvite } from "@/lib/profil";
import { enSalle, fenetreSalle } from "@/lib/salle";
import { supabaseServer } from "@/lib/supabase/server";
import { parFilm } from "@/lib/suggest";
import { ficheSalle } from "@/lib/tmdb";

/** Fiche d'un film à l'affiche : ce qu'il rapporte au cinéma, ses infos, et deux gestes après la séance (le noter, le vouloir en disque). */
export default async function FicheCinema({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  if (!/^\d{1,9}$/.test(raw) || (await estInvite())) notFound();
  const tmdbId = Number(raw);
  const f = await ficheSalle(tmdbId).catch(() => null);
  if (!f) notFound();

  // Déjà connu de ta base ? Alors on sait s'il est sur un disque, dans ta wishlist, et si tu l'as vu en salle.
  const sb = await supabaseServer();
  const { data: ligne } = await sb.from("films").select("id").eq("tmdb_id", tmdbId).maybeSingle();
  const filmId: string | null = ligne?.id ?? null;
  const discs = await getDiscs(), tuiles = parFilm(discs);
  if (filmId && tuiles.some((t) => t.filmId === filmId)) redirect(`/film/${filmId}`); // tu l'as en disque : sa fiche de collection

  const fenetre = fenetreSalle(f.dates), auj = jourLocal(new Date());
  const alAffiche = enSalle(auj, fenetre);
  const [entrees, wish] = filmId
    ? await Promise.all([
        sb.from("letterboxd_entries").select("watched_on").eq("film_id", filmId).not("watched_on", "is", null),
        sb.from("wishlist").select("film_id").eq("film_id", filmId).maybeSingle(),
      ])
    : [null, null];
  const vuSalle = ((entrees?.data ?? []) as { watched_on: string }[]).map((e) => e.watched_on).filter((d) => enSalle(d, fenetre)).sort().at(-1) ?? null;

  const pts = alAffiche ? pointsSalle(tuiles) : null;
  const actuel = pts ? (await getJeu(discs)).points : 0;
  const accent = accentOf(tmdbId);
  const original = f.originalTitle && f.originalTitle !== f.title ? f.originalTitle : null;

  return (
    <>
      <BackHeader href="/#affiche" label="À l'affiche" ariaLabel="Retour à l'accueil" />
      <FicheTete
        titre={f.title}
        poster={<AffichePleine titre={f.title} accent={accent} posterPath={f.posterPath} />}
        hero={<Hero16x9 titre={f.title} accent={accent} backdropPath={f.backdropPath} logoPath={f.logoPath} />}
        meta={[f.director, f.year, f.runtime ? duree(f.runtime) : null].filter(Boolean).join(" · ")}
        puces={<>{f.genres.slice(0, 3).map((g) => <Genre key={g}>{g}</Genre>)}{vuSalle ? <Etat ton="blanc">Vu au cinéma</Etat> : alAffiche ? <Etat>À l'affiche</Etat> : null}</>}
        lateral={pts ? (
          <CartePoints
            kicker={vuSalle ? "Si tu le revois au cinéma" : "Si tu le vois au cinéma"} total={pts.points} lignes={pts.lignes} actuel={actuel}
            explication={`Un film vu en salle rapporte ${pts.base} pts, et ne te coûte jamais de points. Pendant un spécial cinéma, il en vaut 25 ou 30, parfois plus avec une autre promo du jour.`}
            note="Les points arrivent quand tu le notes sur Letterboxd."
          />
        ) : <Synopsis texte={f.overview} carte />}
        lateralBureauSeulement={!pts}
      >
        <Colonnes n={2}>
          <Colonne>
            <Synopsis texte={f.overview} className={pts ? "" : "lg:hidden"} />
            <Notes className={pts ? "" : "lg:mt-0"} toi={null} lb={{ v: null, votes: null }} tmdb={{ v: f.note, votes: f.votes }} />
          </Colonne>
          <Colonne>
            <Section titre="Au cinéma">
              <div className="rounded-[28px] bg-jaune p-[22px] text-encre">
                <span className="inline-block rounded-[14px] bg-encre px-3.5 py-[7px] font-display text-[28px] leading-none text-white">{alAffiche ? "À L'AFFICHE" : "EN SALLE"}</span>
                <div className="mt-3.5">
                  {fenetre && <LigneDisque k="Sortie au Canada" v={dateFr(fenetre.debut)} />}
                  {f.runtime && <LigneDisque k="Durée" v={duree(f.runtime)} />}
                  {f.director && <LigneDisque k="Réalisation" v={f.director} />}
                  {original && <LigneDisque k="Titre original" v={original} />}
                  {vuSalle && <LigneDisque k="Vu au cinéma le" v={dateFr(vuSalle)} />}
                </div>
                {!alAffiche && <p className="m-0 mt-3 text-[15px] font-semibold leading-snug">Ce film n'est plus à l'affiche : un visionnement n'y compterait pas comme une sortie au cinéma.</p>}
              </div>
            </Section>
            <Section titre="Après la séance">
              <div className="flex flex-col gap-2.5">
                <a href={`https://letterboxd.com/tmdb/${tmdbId}`} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] items-center justify-center rounded-full bg-orange text-[17px] font-bold text-encre">Le noter sur Letterboxd</a>
                <BoutonWishSalle tmdbId={tmdbId} dedans={!!wish?.data} />
              </div>
            </Section>
          </Colonne>
        </Colonnes>
      </FicheTete>
      <Footer invite={false} />
    </>
  );
}
