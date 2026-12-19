import { Fragment } from "react";
import { notFound } from "next/navigation";
import { AjouterFilms } from "@/components/AjouterFilms";
import { AffichePleine, CarteDansCoffret, CarteDisque, CartePoints, Colonne, Colonnes, Etat, FicheTete, Genre, Hero16x9, Notes, Rejouabilite, Synopsis } from "@/components/Fiche";
import { Footer } from "@/components/Footer";
import { BackHeader } from "@/components/Ui";
import { duree } from "@/lib/format";
import { getDiscs } from "@/lib/data";
import { indexRejouabilite } from "@/lib/replay-index";
import { estInvite } from "@/lib/profil";
import { pointsAujourdhui } from "@/lib/jeu";
import { getJeu } from "@/lib/saga";
import { parFilm } from "@/lib/suggest";
import { chargerNotes, type NotesPubliques } from "@/lib/notes-publiques";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

const MOIS30 = 30 * 864e5;

/** Notes publiques (Letterboxd, TMDB) : lues en base, rafraîchies au plus une fois par mois quand c'est toi qui ouvres la fiche. */
async function notesDuFilm(filmId: string, invite: boolean): Promise<NotesPubliques> {
  const sb = invite ? supabaseAdmin() : await supabaseServer();
  const { data } = await sb.from("films").select("tmdb_id, tmdb_rating, tmdb_votes, lb_rating, lb_votes, ratings_at").eq("id", filmId).maybeSingle();
  if (!data) return { tmdb: null, tmdbVotes: null, lb: null, lbVotes: null };
  const dep = (x: number | string | null) => (x === null ? null : Number(x));
  const cur: NotesPubliques = { tmdb: dep(data.tmdb_rating), tmdbVotes: data.tmdb_votes, lb: dep(data.lb_rating), lbVotes: data.lb_votes };
  const perime = !data.ratings_at || Date.now() - Date.parse(data.ratings_at) > MOIS30;
  if (invite || !perime) return cur;
  const n = await chargerNotes(data.tmdb_id);
  if (n.tmdb === null && n.lb === null) return cur;
  await sb.from("films").update({ tmdb_rating: n.tmdb, tmdb_votes: n.tmdbVotes, lb_rating: n.lb, lb_votes: n.lbVotes, ratings_at: new Date().toISOString() }).eq("id", filmId);
  return n;
}
/** Fiche d'un film : un seul exemplaire affiché, même s'il est sur plusieurs disques ou dans un coffret. */
export default async function FicheFilm({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const invite = await estInvite();
  const discs = await getDiscs();
  const tuiles = parFilm(discs);
  const f = tuiles.find((t) => t.filmId === id);
  if (!f) notFound();
  const pts = invite ? null : pointsAujourdhui(tuiles, f.filmId);
  const actuel = pts ? (await getJeu(discs)).points : 0;
  const ir = invite ? null : indexRejouabilite(f, tuiles);
  const copies = f.copies ?? [];
  const notes = await notesDuFilm(f.filmId, invite);

  const synopsis = f.synopsis;
  return (
    <>
      <BackHeader href="/" label="Ma collection" ariaLabel="Retour à l'accueil" />
      <FicheTete
        titre={f.title}
        poster={<AffichePleine titre={f.title} accent={f.accent} posterPath={f.posterPath} />}
        hero={<Hero16x9 titre={f.title} accent={f.accent} backdropPath={f.backdropPath} logoPath={f.logoPath} />}
        meta={[f.director, f.year || null, f.runtime ? duree(f.runtime) : null].filter(Boolean).join(" · ")}
        puces={<>{f.genres.slice(0, 3).map((g) => <Genre key={g}>{g}</Genre>)}{!invite && (f.seen ? <Etat ton="blanc">Vu</Etat> : <Etat>À voir</Etat>)}</>}
        lateral={pts ? (
          <CartePoints
            kicker="Si tu le regardes ce soir" total={pts.points} lignes={pts.lignes} actuel={actuel}
            note="Les points arrivent quand tu le notes sur Letterboxd."
          />
        ) : <Synopsis texte={synopsis} carte />}
        lateralBureauSeulement={!pts}
      >
        <Colonnes n={ir ? 3 : 2}>
          <Colonne>
            <Synopsis texte={synopsis} className={pts ? "" : "lg:hidden"} />
            <Notes className={pts ? "" : "lg:mt-0"} toi={invite ? null : { note: f.rating, vu: f.seen, date: f.watched }} lb={{ v: notes.lb, votes: notes.lbVotes }} tmdb={{ v: notes.tmdb, votes: notes.tmdbVotes }} />
          </Colonne>
          <Colonne>
            {copies.map((c) => {
              const d = discs.find((x) => x.id === c.discId);
              if (!d) return null;
              if (c.boxTitle) {
                return <section key={c.discId} className="mt-[30px]"><h2 className="m-0 mb-3 text-xl font-semibold">{invite ? "Le disque" : "Ton disque"}</h2><CarteDansCoffret discId={c.discId} format={c.format} boxTitle={c.boxTitle} nbFilms={c.nbFilms} /></section>;
              }
              return (
                <Fragment key={c.discId}>
                  <CarteDisque d={d} invite={invite} />
                  {!invite && <div className="mt-3"><AjouterFilms discId={d.id} existants={[]} /></div>}
                </Fragment>
              );
            })}
          </Colonne>
          <Colonne>{ir && <Rejouabilite ir={ir} />}</Colonne>
        </Colonnes>
      </FicheTete>
      <Footer invite={invite} />
    </>
  );
}
