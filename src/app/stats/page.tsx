import { Stats } from "@/components/Stats";
import { getDatesVues, getDiscs, getSettings } from "@/lib/data";
import { coutParMois, stock, totalDepense } from "@/lib/stats";

export default async function Page() {
  const [discs, s, dates] = await Promise.all([getDiscs(), getSettings(), getDatesVues()]);
  return <Stats stock={stock(discs)} depense={totalDepense(discs)} nbDisques={discs.length} cout={coutParMois(discs, dates, s)} netflix={s.netflixMonthly} />;
}
