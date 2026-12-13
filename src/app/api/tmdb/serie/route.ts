import { NextResponse, type NextRequest } from "next/server";
import { tvDetails } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
  try {
    return NextResponse.json(await tvDetails(id));
  } catch {
    return NextResponse.json({ error: "Série introuvable" }, { status: 502 });
  }
}
