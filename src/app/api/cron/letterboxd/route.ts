import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { completerOrigines, syncRss } from "@/lib/import-core";
import { recalculerWishlist } from "@/lib/wish-score";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

const ok = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Appelée par la fonction planifiée Netlify (netlify/functions/sync-letterboxd.mts), avec CRON_SECRET. */
async function run(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const recu = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || !ok(recu, secret)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const sb = supabaseAdmin();
  const { data, error } = await sb.from("settings").select("user_id, letterboxd_rss_url").not("letterboxd_rss_url", "is", null);
  if (error) return NextResponse.json({ error: "Lecture des réglages impossible" }, { status: 500 });

  const resultats = [];
  for (const s of data ?? []) {
    try { { const r = await syncRss(sb, s.user_id, s.letterboxd_rss_url!); resultats.push({ ok: true, ...r, origines: await completerOrigines(sb, s.user_id).catch(() => 0), wishlist: await recalculerWishlist(sb, s.user_id) }); } }
    catch (e) { resultats.push({ ok: false, erreur: e instanceof Error ? e.message : "Erreur" }); }
  }
  return NextResponse.json({ resultats });
}

export const GET = run;
export const POST = run;
