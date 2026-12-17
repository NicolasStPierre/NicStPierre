import { Stats } from "@/components/Stats";
import { getDatesVues, getDiscs, getSeries, getSettings } from "@/lib/data";
import { jeu } from "@/lib/jeu";
import { parFilm } from "@/lib/suggest";
import { coutParMois, stock, totalDepense } from "@/lib/stats";

export default async function Page() {
  const [discs, series, s, dates] = await Promise.all([getDiscs(), getSeries(), getSettings(), getDatesVues()]);
  return <Stats stock={stock(discs, series)} depense={totalDepense(discs, series)} nbDisques={discs.length} nbSeries={series.length} cout={coutParMois(discs, dates, s, new Date(), series)} netflix={s.netflixMonthly} jeu={jeu(parFilm(discs))} />;
}
