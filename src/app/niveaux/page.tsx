import { Niveaux } from "@/components/Niveaux";
import { getDiscs, getEntrees } from "@/lib/data";
import { jeu } from "@/lib/jeu";
import { parFilm } from "@/lib/suggest";

export default async function Page() {
  const [discs, entrees] = await Promise.all([getDiscs(), getEntrees()]);
  return <Niveaux jeu={jeu(parFilm(discs), entrees)} />;
}
