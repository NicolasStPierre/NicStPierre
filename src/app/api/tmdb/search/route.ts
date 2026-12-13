import { NextResponse, type NextRequest } from "next/server";
import { searchMovies, searchSeries } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (q.trim().length < 2) return NextResponse.json({ results: [] });
  try {
    return NextResponse.json({ results: await (req.nextUrl.searchParams.get("kind") === "series" ? searchSeries(q) : searchMovies(q)) });
  } catch {
    return NextResponse.json({ error: "Recherche indisponible" }, { status: 502 });
  }
}
