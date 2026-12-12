import type { WishItem } from "./types";
import { nombre } from "./format";

export type Verdict = "go" | "maybe" | "wait" | "see";

/** Indice d'achat : moyenne des critères disponibles (deux si le film n'est pas vu). */
export function indice(w: WishItem): number {
  const v = [w.tastes, w.opinion, w.replay].filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0;
}

export function verdict(w: WishItem): { key: Verdict; label: string; n: number } {
  const n = indice(w);
  if (w.opinion === null) return { key: "see", label: "À voir d'abord", n };
  if (n >= 8) return { key: "go", label: "Oui, fonce", n };
  if (n >= 6.5) return { key: "maybe", label: "Plutôt oui", n };
  return { key: "wait", label: "Pas pressé", n };
}

export const scoreFr = (n: number) => nombre(n, 1);
