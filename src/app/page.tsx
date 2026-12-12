import { Accueil } from "@/components/Accueil";
import { getDiscs } from "@/lib/data";
import { estInvite } from "@/lib/profil";
import { stock } from "@/lib/stats";

export default async function Page() {
  const [discs, invite] = await Promise.all([getDiscs(), estInvite()]);
  return <Accueil discs={discs} semaines={stock(discs).semaines} invite={invite} />;
}
