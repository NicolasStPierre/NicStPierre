import { Accueil } from "@/components/Accueil";
import { getDiscs, getSeries } from "@/lib/data";
import { estInvite } from "@/lib/profil";
import { stock } from "@/lib/stats";

export default async function Page() {
  const [discs, series, invite] = await Promise.all([getDiscs(), getSeries(), estInvite()]);
  const semaines = stock(discs, series).semaines; // compte aussi les saisons pas encore vues
  return <Accueil discs={discs} series={series} semaines={semaines} invite={invite} />;
}
