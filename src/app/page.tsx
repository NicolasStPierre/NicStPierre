import { Accueil } from "@/components/Accueil";
import { getDiscs, getEntrees, getSeries } from "@/lib/data";
import { estInvite } from "@/lib/profil";
import { jeu } from "@/lib/jeu";
import { parFilm } from "@/lib/suggest";
import { stock } from "@/lib/stats";

export default async function Page() {
  const [discs, series, invite] = await Promise.all([getDiscs(), getSeries(), estInvite()]);
  const points = invite ? null : jeu(parFilm(discs), await getEntrees());
  const semaines = stock(discs, series).semaines; // compte aussi les saisons pas encore vues
  return <Accueil discs={discs} series={series} semaines={semaines} invite={invite} jeu={points} />;
}
