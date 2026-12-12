import { Stats } from "@/components/Stats";
import { getDiscs, getSettings } from "@/lib/data";
import { stock, totalDepense } from "@/lib/stats";

export default async function Page() {
  const [discs, s] = await Promise.all([getDiscs(), getSettings()]);
  return <Stats stock={stock(discs)} depense={totalDepense(discs)} nbDisques={discs.length} gaston={s.gastonMonthly} netflix={s.netflixMonthly} />;
}
