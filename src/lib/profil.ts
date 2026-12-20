import "server-only";
import { cookies } from "next/headers";
import type { Disc, Serie } from "./types";

export const COOKIE_PROFIL = "gc_profil";

/** Profil invité : voit la collection (titres, affiches, formats, détails techniques), rien de personnel. */
export async function estInvite(): Promise<boolean> {
  return (await cookies()).get(COOKIE_PROFIL)?.value === "invite";
}

export const serieInvite = (s: Serie): Serie => ({ ...s, price: 0, priceKnown: false, purchased: "", seen: [], seenDates: {} });

/** Retire tout ce qui est personnel : prix, date d'achat, notes et visionnements Letterboxd. */
export function pourInvite(d: Disc): Disc {
  return {
    ...d, price: 0, priceKnown: false, purchased: "", seen: false, watched: null, rating: null, views: 0, dates: [],
    compilation: d.compilation.map((c) => ({ ...c, rating: null, views: 0, dates: [], seen: false, watched: null })),
  };
}
