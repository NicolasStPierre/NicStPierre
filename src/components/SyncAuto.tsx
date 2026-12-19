"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { syncAuto } from "@/lib/actions";

const CLE = "gc_sync";
const DELAI = 10 * 60 * 1000; // pas plus d'une synchronisation toutes les 10 minutes

/** Synchronise Letterboxd à l'ouverture de l'app et quand on y revient : un film loggé apparaît sans attendre l'heure pile. */
export function SyncAuto() {
  const path = usePathname();
  const active = !path.startsWith("/connexion") && !path.startsWith("/auth");
  useEffect(() => {
    if (!active) return;
    const lancer = () => {
      if (document.visibilityState !== "visible") return;
      const dernier = Number(localStorage.getItem(CLE) ?? 0);
      if (Date.now() - dernier < DELAI) return;
      localStorage.setItem(CLE, String(Date.now()));
      syncAuto().catch(() => localStorage.removeItem(CLE));
    };
    lancer();
    document.addEventListener("visibilitychange", lancer);
    return () => document.removeEventListener("visibilitychange", lancer);
  }, [active]);
  return null;
}
