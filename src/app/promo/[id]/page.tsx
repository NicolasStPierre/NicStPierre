import { notFound } from "next/navigation";
import { PromoDetail } from "@/components/PromoDetail";
import { getDiscs } from "@/lib/data";
import { contexte, filmsDePromo } from "@/lib/jeu";
import { estInvite } from "@/lib/profil";
import { getJeu } from "@/lib/saga";
import { parFilm } from "@/lib/suggest";

/** La page d'une promo du jour : tous les films de ta collection qu'elle touche (l'accueil n'en montre que quelques-uns). */
export default async function PagePromo({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  if (await estInvite()) notFound();
  const discs = await getDiscs();
  const jeu = await getJeu(discs);
  const bande = jeu.promos.find((p) => p.special.id === id);
  const special = bande?.special ?? jeu.speciaux.find((s) => s.id === id);
  if (!special) notFound(); // promo finie : elle n'existe plus aujourd'hui
  const tuiles = parFilm(discs);
  const films = bande?.saga ? [] : filmsDePromo(tuiles, contexte(tuiles), jeu.aujourdhui, special);
  return <PromoDetail special={special} bande={bande ?? null} films={films} />;
}
