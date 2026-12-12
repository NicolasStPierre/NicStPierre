import { Stats } from "@/components/Stats";
import { discs, settings } from "@/lib/sample-data";
import { stock, totalDepense } from "@/lib/stats";

export default function Page() {
  return <Stats stock={stock(discs)} depense={totalDepense(discs)} nbDisques={discs.length} gaston={settings.gastonMonthly} netflix={settings.netflixMonthly} />;
}
