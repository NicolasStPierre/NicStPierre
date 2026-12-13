import { Accueil } from "@/components/Accueil";
import { getDiscs, getSeries } from "@/lib/data";
import { estInvite } from "@/lib/profil";
import { minutesAVoir } from "@/lib/series";
import { FILMS_PAR_SEMAINE, stock } from "@/lib/stats";

export default async function Page() {
  const [discs, series, invite] = await Promise.all([getDiscs(), getSeries(), estInvite()]);
  // le stock compte aussi les saisons pas encore vues : une saison de 10 h pèse comme environ 5 films de 2 h
  const semaines = stock(discs).semaines + Math.ceil(series.reduce((a, s) => a + minutesAVoir(s), 0) / 120 / FILMS_PAR_SEMAINE);
  return <Accueil discs={discs} series={series} semaines={semaines} invite={invite} />;
}
