import { Feed } from "@/components/Feed";
import { getDiscs, getFeed } from "@/lib/data";
import { jourLocal } from "@/lib/jeu";
import { getJeu } from "@/lib/saga";

export default async function Page() {
  const now = new Date();
  const discs = await getDiscs();
  const [{ posts, wishFilmIds }, jeu] = await Promise.all([getFeed(discs), getJeu(discs, now)]);

  // Chaque visionnement reçoit ce qu'il a rapporté : le gain (ou la perte) du même film, le plus récent à cette date.
  const avecPoints = posts.map((p) => {
    if (!p.film) return p;
    const g = jeu.journal.find((x) => x.filmId === p.film!.filmId && x.date <= p.jour);
    return g ? { ...p, gain: { points: g.points, raisons: g.raisons, salle: g.salle } } : p;
  });

  // Le bilan des 7 derniers jours
  const depuis = jourLocal(new Date(now.getTime() - 7 * 864e5));
  const sem = jeu.journal.filter((x) => x.date > depuis);
  const semaine = { points: jeu.semaine, disque: sem.filter((x) => x.points > 0 && !x.salle && !x.serie).length, saisons: sem.filter((x) => x.serie).length, cinema: sem.filter((x) => x.salle).length, ailleurs: sem.filter((x) => x.points < 0).length };

  return <Feed posts={avecPoints} wishFilmIds={wishFilmIds} semaine={semaine} />;
}
