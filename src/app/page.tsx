import { Accueil } from "@/components/Accueil";
import { getDiscs, getEntrees, getSeries } from "@/lib/data";
import { estInvite } from "@/lib/profil";
import { getAffiche } from "@/lib/cinema";
import { jeu } from "@/lib/jeu";
import { parFilm } from "@/lib/suggest";
import { stock } from "@/lib/stats";
import type { Disc } from "@/lib/types";

/** L'accueil n'affiche ni synopsis (sauf au profil invité) ni caractéristiques techniques : on ne les envoie pas au navigateur. */
const allege = (discs: Disc[], invite: boolean): Disc[] =>
  discs.map((d) => ({ ...d, ratio: "", hdr: "", sound: "", subs: "", region: "", bonus: "", synopsis: invite ? d.synopsis : undefined, compilation: d.compilation.map((c) => ({ ...c, synopsis: invite ? c.synopsis : null })) }));

export default async function Page() {
  const [discs, series, invite] = await Promise.all([getDiscs(), getSeries(), estInvite()]);
  const [entrees, affiche] = invite ? [[], []] : await Promise.all([getEntrees(), getAffiche()]);
  const points = invite ? null : jeu(parFilm(discs), entrees);
  const semaines = stock(discs, series).semaines; // compte aussi les saisons pas encore vues
  return <Accueil discs={allege(discs, invite)} series={series} semaines={semaines} invite={invite} jeu={points} affiche={affiche} />;
}
