"use client";

import { useEffect, useState } from "react";

const ZONE = "America/Montreal";

/** Minuit (heure de Montréal) qui suit le dernier jour de la promo, en millisecondes. */
function finDuJour(fin: string): number {
  const [a, m, j] = fin.split("-").map(Number);
  const essai = Date.UTC(a, m - 1, j + 1, 0, 0, 0);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(essai));
  const g = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
  const local = Date.UTC(g.year, g.month - 1, g.day, g.hour, g.minute, g.second);
  return essai - (local - essai);
}

const deux = (n: number) => String(n).padStart(2, "0");

/** Le temps qu'il reste, du plus gros au plus fin : « 2 j 5 h », « 5 h 12 min », « 12 min 09 s ». */
export function restant(ms: number): string {
  if (ms <= 0) return "terminé";
  const s = Math.floor(ms / 1000), j = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), min = Math.floor((s % 3600) / 60);
  if (j > 0) return `${j} j ${h} h`;
  if (h > 0) return `${h} h ${deux(min)} min`;
  return `${min} min ${deux(s % 60)} s`;
}

/** Décompte vivant jusqu'à la fin de la promo. Avant l'affichage dans le navigateur, on donne la date de fin (le serveur ne connaît pas l'heure de l'utilisateur). */
export function Decompte({ fin, secours }: { fin: string; secours: string }) {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const cible = finDuJour(fin);
    const tick = () => setMs(cible - Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [fin]);
  return <span suppressHydrationWarning>{ms === null ? secours : ms <= 0 ? "terminé" : `fin dans ${restant(ms)}`}</span>;
}
