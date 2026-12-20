"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { quitterInvite } from "@/lib/actions";
import { Decompte } from "./Decompte";
import { IconBarcode } from "./Icons";
import type { ModePromo } from "@/lib/promo";
import { TABS } from "./TabBar";

/** Pages qui profitent de toute la largeur sur ordinateur ; les autres restent en colonne centrée. */
const LARGE = (p: string) => p === "/" || p.startsWith("/stats") || p.startsWith("/wishlist") || p.startsWith("/disque") || p.startsWith("/film") || p.startsWith("/serie") || p.startsWith("/cinema") || p.startsWith("/feed") || p.startsWith("/promo");

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function Shell({ children, invite = false, promo = null }: { children: ReactNode; invite?: boolean; promo?: ModePromo | null }) {
  const path = usePathname();
  const connexion = path.startsWith("/connexion");
  return (
    <>
      {!connexion && (
        <header className="sticky top-0 z-20 hidden h-[76px] items-center gap-7 border-b border-trait bg-barre px-12 lg:flex">
          <Link href="/" className="flex flex-none items-center gap-3 whitespace-nowrap">
            <svg aria-hidden width="36" height="36" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="26" fill="#ff7a33" />
              <circle cx="28" cy="28" r="17" fill="none" stroke="#0c0910" strokeOpacity=".3" strokeWidth="2" />
              <circle cx="28" cy="28" r="8" fill="#232125" />
            </svg>
            <span className="font-display text-[26px] uppercase leading-none tracking-[.03em]">Gaston Club</span>
          </Link>
          <nav aria-label="Navigation principale" className="flex flex-none gap-1.5">
            {(invite ? TABS.slice(0, 1) : TABS).map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.match(path) ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-full px-5 text-base font-semibold ${t.match(path) ? "bg-jaune text-encre" : "text-doux"}`}>{t.label}</Link>
            ))}
          </nav>
          <div className="flex-1" />
          {invite ? (
            <form action={quitterInvite}>
              <button type="submit" className="flex min-h-12 flex-none items-center whitespace-nowrap rounded-full border-2 border-trait bg-transparent px-[22px] text-base font-semibold text-white">Profil invité · Quitter</button>
            </form>
          ) : (
            <Link href="/ajouter" className="flex min-h-12 flex-none items-center gap-2.5 whitespace-nowrap rounded-full bg-orange px-[22px] text-base font-bold text-encre">
              <IconBarcode size={20} />Ajouter un disque
            </Link>
          )}
        </header>
      )}
      {!connexion && promo && (
        <Link href="/" aria-label={`Mode promo : tous les points ×${String(promo.x).replace(".", ",")}`} className="sticky top-0 z-30 flex min-h-11 items-center justify-center gap-x-3 gap-y-0 bg-orange px-5 py-1.5 text-encre lg:top-[76px]">
          <b className="font-display text-xl font-normal uppercase leading-none lg:text-2xl">Tout ×{String(promo.x).replace(".", ",")}</b>
          <span className="text-sm font-bold leading-tight lg:text-base">{promo.titre} · <Decompte fin={promo.fin} secours={`jusqu'au ${Number(promo.fin.slice(8))} ${MOIS[Number(promo.fin.slice(5, 7)) - 1]}`} /></span>
        </Link>
      )}
      <div className={`relative z-[1] mx-auto flex min-h-dvh max-w-[430px] flex-col pb-[calc(72px+env(safe-area-inset-bottom))] lg:min-h-[calc(100dvh-76px)] lg:pb-0 ${connexion ? "" : "lg:w-full"} ${LARGE(path) ? "lg:max-w-[1280px] lg:px-12" : "lg:max-w-[760px]"}`}>
        {children}
      </div>
    </>
  );
}
