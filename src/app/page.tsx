import { Accueil } from "@/components/Accueil";
import { discs } from "@/lib/sample-data";
import { stock } from "@/lib/stats";

export default function Page() {
  return <Accueil discs={discs} semaines={stock(discs).semaines} />;
}
