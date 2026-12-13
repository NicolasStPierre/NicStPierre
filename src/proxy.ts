import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Rafraîchit la session Supabase et renvoie vers /connexion quand personne n'est connecté. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  // Profil invité : seulement l'accueil et les fiches de disques.
  const invite = request.cookies.get("gc_profil")?.value === "invite";
  if (invite && !(path === "/" || path.startsWith("/disque/") || path.startsWith("/film/") || path.startsWith("/serie/") || path.startsWith("/connexion") || path.startsWith("/auth"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const publique = path.startsWith("/connexion") || path.startsWith("/auth") || path.startsWith("/api/cron"); // /api/cron a son propre secret
  if (!data?.claims && !publique && !invite) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (data?.claims && !invite && path.startsWith("/connexion")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icons/|manifest.webmanifest|favicon.ico).*)"],
};
