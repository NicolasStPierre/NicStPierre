"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBarcode, IconBars, IconBookmark, IconFeed, IconHome } from "./Icons";

export const TABS = [
  { href: "/", label: "Accueil", icon: <IconHome />, match: (p: string) => p === "/" || p.startsWith("/disque") },
  { href: "/wishlist", label: "Wishlist", icon: <IconBookmark />, match: (p: string) => p.startsWith("/wishlist") },
  { href: "/ajouter", label: "Ajouter", icon: <IconBarcode />, match: (p: string) => p.startsWith("/ajouter") },
  { href: "/stats", label: "Stats", icon: <IconBars />, match: (p: string) => p.startsWith("/stats") },
  { href: "/feed", label: "Feed", icon: <IconFeed />, match: (p: string) => p.startsWith("/feed") },
];

export function TabBar({ invite = false }: { invite?: boolean }) {
  const path = usePathname();
  if (path.startsWith("/connexion") || invite) return null;
  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 lg:hidden bottom-0 z-10 mx-auto flex max-w-[430px] gap-1.5 border-t border-trait bg-barre px-2 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))]"
    >
      {TABS.map((t) => {
        const on = t.match(path);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold ${on ? "bg-jaune text-encre" : "text-doux"}`}
          >
            {t.icon}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
