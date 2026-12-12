import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await supabase.auth.getUser();
      // première connexion : crée la ligne de réglages (17 $ / 18 $ par défaut)
      if (data.user) await supabase.from("settings").upsert({ user_id: data.user.id }, { onConflict: "user_id", ignoreDuplicates: true });
      return NextResponse.redirect(`${origin}/`);
    }
  }
  return NextResponse.redirect(`${origin}/connexion?erreur=1`);
}
