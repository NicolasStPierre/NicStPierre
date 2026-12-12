import { NextResponse, type NextRequest } from "next/server";
import { validGtin, variantes } from "@/lib/barcode";
import { supabaseServer } from "@/lib/supabase/server";
import { searchMovies } from "@/lib/tmdb";
import { lookupUpc } from "@/lib/upc";
import { detectFormat, nettoyerTitre } from "@/lib/upc-parse";

/** Code-barres → disque : déjà possédé ? sinon UPCitemdb → titre nettoyé → candidats TMDB. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  if (!validGtin(code)) return NextResponse.json({ error: "Code invalide" }, { status: 400 });

  const sb = await supabaseServer();
  const { data: deja } = await sb.from("discs").select("id, films!discs_film_id_fkey(title)").in("barcode", variantes(code)).limit(1).maybeSingle();
  if (deja) {
    const f = deja.films as unknown as { title: string } | null;
    return NextResponse.json({ already: { id: deja.id, title: f?.title ?? "ce disque" } });
  }

  try {
    const produit = await lookupUpc(code);
    if (!produit) return NextResponse.json({ found: false });
    const { titre, annee } = nettoyerTitre(produit.title);
    const format = detectFormat(produit.title);
    if (format === "DVD") return NextResponse.json({ found: true, dvd: true, upcTitle: produit.title, cleaned: titre });
    let candidates = await searchMovies(titre, annee);
    if (!candidates.length && annee) candidates = await searchMovies(titre);
    return NextResponse.json({ found: true, upcTitle: produit.title, cleaned: titre, format, candidates: candidates.slice(0, 3) });
  } catch (e) {
    const limite = e instanceof Error && e.message === "limite";
    return NextResponse.json({ error: limite ? "limite" : "indisponible" }, { status: 502 });
  }
}
