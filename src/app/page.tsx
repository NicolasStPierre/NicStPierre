import { Accueil } from "@/components/Accueil";
import { getDiscs } from "@/lib/data";
import { stock } from "@/lib/stats";

export default async function Page() {
  const discs = await getDiscs();
  return <Accueil discs={discs} semaines={stock(discs).semaines} />;
}
