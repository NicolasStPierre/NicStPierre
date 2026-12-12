import { signOut } from "@/lib/actions";

export function Footer() {
  return (
    <footer className="px-5 pt-8 pb-6 text-xs leading-relaxed text-doux">
      <p className="m-0">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <form action={signOut} className="mt-3">
        <button type="submit" className="min-h-11 rounded-full border-2 border-trait bg-transparent px-4 text-sm font-semibold text-doux">Se déconnecter</button>
      </form>
    </footer>
  );
}
