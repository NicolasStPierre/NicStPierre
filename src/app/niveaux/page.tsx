import { Niveaux } from "@/components/Niveaux";
import { getDiscs } from "@/lib/data";
import { getJeu } from "@/lib/saga";

export default async function Page() {
  const discs = await getDiscs();
  return <Niveaux jeu={await getJeu(discs)} />;
}
