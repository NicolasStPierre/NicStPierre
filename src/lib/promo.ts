import { getDiscs } from "./data";
import { contexte, jourLocal, multDe, toutLeCatalogue } from "./jeu";
import { estInvite } from "./profil";
import { parFilm } from "./suggest";

export interface ModePromo { titre: string; x: number; fin: string }

/** Le multiplicateur sur tout le catalogue d'aujourd'hui, s'il y en a un : sert au bandeau de toutes les pages. Jamais pour l'invité. */
export async function getModePromo(): Promise<ModePromo | null> {
  try {
    if (await estInvite()) return null;
    const discs = await getDiscs();
    const s = contexte(parFilm(discs)).sp(jourLocal(new Date())).find(toutLeCatalogue);
    return s ? { titre: s.titre, x: multDe(s), fin: s.fin } : null;
  } catch {
    return null; // pas connecté (page de connexion) ou base injoignable : pas de bandeau
  }
}
