import { Stats } from "@/components/Stats";
import { getDatesVues, getDiscs, getEntrees, getSeries, getSettings } from "@/lib/data";
import { jeu } from "@/lib/jeu";
import { parFilm } from "@/lib/suggest";
import { coutParMois, stock, totalDepense } from "@/lib/stats";

export default async function Page() {
  const [discs, series, s, dates, entrees] = await Promise.all([getDiscs(), getSeries(), getSettings(), getDatesVues(), getEntrees()]);
  return <Stats stock={stock(discs, series)} depense={totalDepense(discs, series)} nbDisques={discs.length} nbSeries={series.length} cout={coutParMois(discs, dates, s, new Date(), series)} netflix={s.netflixMonthly} jeu={jeu(parFilm(discs), entrees)} />;
}
