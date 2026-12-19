import { notFound, redirect } from "next/navigation";
import { AjouterFilms } from "@/components/AjouterFilms";
import { AffichePleine, CarteDisque, CartePoints, Etat, FicheTete, Genre, Hero16x9, Colonne, Colonnes, RailAffiches, Section, Synopsis, type Affiche } from "@/components/Fiche";
import { Footer } from "@/components/Footer";
import { ReglerCoffret } from "@/components/ReglerCoffret";
import { BackHeader } from "@/components/Ui";
import { getDisc, getDiscs } from "@/lib/data";
import { duree } from "@/lib/format";
import { pointsAujourdhui, type LignePoints } from "@/lib/jeu";
import { getJeu } from "@/lib/saga";
import { estInvite } from "@/lib/profil";
import { nbFilms } from "@/lib/stats";
import { parFilm } from "@/lib/suggest";

/** Fiche d'un coffret : plusieurs films sur un même disque. Un disque, un film : tout est sur la fiche du film. */
export default async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const d = await getDisc((await params).id);
  if (!d) notFound();
  if (d.compilation.length === 0) redirect(`/film/${d.filmId}`);
  const invite = await estInvite();
  const nom = d.boxTitle ?? d.title;
  // films du disque, dans l'ordre ; le film principal n'en est pas un quand il ne fait que nommer le coffret
  const contenu = [...(d.mainIsBox ? [] : [{ filmId: d.filmId, title: d.title, year: d.year, runtime: d.runtime, posterPath: d.posterPath ?? null, seen: d.seen }]), ...d.compilation];
  const aVoir = contenu.filter((c) => !c.seen);

  // points à gagner : la somme de ce que vaut chaque film pas encore vu sur disque
  let lignes: LignePoints[] = [], total = 0, actuel = 0;
  if (!invite && aVoir.length) {
    const discs = await getDiscs(), tuiles = parFilm(discs);
    lignes = aVoir.flatMap((c) => { const p = pointsAujourdhui(tuiles, c.filmId); return p ? [{ libelle: c.title, points: p.points }] : []; });
    total = lignes.reduce((t, l) => t + l.points, 0);
    if (total) actuel = (await getJeu(discs)).points;
  }

  const films: Affiche[] = contenu.map((c) => ({
    filmId: c.filmId, title: c.title, posterPath: c.posterPath,
    sous: [c.year || null, c.runtime ? duree(c.runtime) : null].filter(Boolean).join(" · "),
    etat: invite ? null : c.seen ? "vu" : "avoir",
  }));
  const synopsis = d.synopsis;
  const lateral = total > 0
    ? <CartePoints kicker="À gagner dans ce coffret" total={total} lignes={lignes} actuel={actuel} note="Les points arrivent quand tu notes chaque film sur Letterboxd." />
    : <Synopsis titre="À propos du coffret" texte={synopsis} carte />;

  return (
    <>
      <BackHeader href="/" label="Ma collection" ariaLabel="Retour à l'accueil" />
      <FicheTete
        titre={nom}
        poster={<AffichePleine titre={nom} accent={d.accent} posterPath={d.posterPath} />}
        hero={<Hero16x9 titre={nom} accent={d.accent} backdropPath={d.backdropPath} logoPath={d.logoPath} texte={!d.mainIsBox && !!d.boxTitle} />}
        meta={`Coffret · ${nbFilms(d)} films sur 1 disque`}
        puces={<>{d.genres.slice(0, 2).map((g) => <Genre key={g}>{g}</Genre>)}{!invite && (aVoir.length ? <Etat>{aVoir.length} film{aVoir.length > 1 ? "s" : ""} à voir</Etat> : <Etat ton="blanc">Tout vu</Etat>)}</>}
        lateral={lateral}
        lateralBureauSeulement={total === 0}
      >
        <Section titre="Contenu du disque" petit={`${nbFilms(d)} films`} className="lg:mt-6"><RailAffiches films={films} accent={d.accent} /></Section>
        <Colonnes n={2}>
          <Colonne>
            <Synopsis titre="À propos du coffret" texte={synopsis} className={`order-1 ${total === 0 ? "lg:hidden" : ""}`} />
            {!invite && <Section className="order-3"><AjouterFilms discId={d.id} existants={d.compilation.map((c) => ({ filmId: c.filmId, title: c.title, year: c.year }))} /></Section>}
          </Colonne>
          <Colonne>
            <CarteDisque titre="Sur ce disque" d={d} invite={invite} className="order-2" />
            {!invite && <Section className="order-4"><ReglerCoffret discId={d.id} boxTitle={d.boxTitle ?? ""} mainIsBox={d.mainIsBox} titrePrincipal={d.title} /></Section>}
          </Colonne>
        </Colonnes>
      </FicheTete>
      <Footer invite={invite} />
    </>
  );
}
