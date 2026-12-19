"use client";
import { useEffect, useState } from "react";
import type { Niveau } from "@/lib/jeu";

const CLE = "gc_niveau_vu";

/** Bannière au passage d'un niveau : compare le niveau actuel à celui que ce navigateur a vu la dernière fois. */
export function NiveauAtteint({ niveau }: { niveau: Niveau }) {
  const [monte, setMonte] = useState(false);
  useEffect(() => {
    const vu = Number(localStorage.getItem(CLE));
    if (vu && niveau.n > vu) setMonte(true);
    localStorage.setItem(CLE, String(vu ? Math.max(vu, niveau.n) : niveau.n)); // première visite : on mémorise, sans fête
  }, [niveau.n]);
  if (!monte) return null;
  return (
    <div role="status" className="mx-5 lg:mx-0 mt-5 flex items-center justify-between gap-3 rounded-3xl bg-orange p-5 text-encre">
      <div><div className="text-[13px] font-bold uppercase tracking-[.1em]">Niveau {niveau.n} atteint</div><div className="font-display text-[32px] uppercase leading-none">{niveau.nom}</div></div>
      <button onClick={() => setMonte(false)} className="min-h-11 flex-none rounded-full bg-encre px-4 text-sm font-bold text-orange">OK</button>
    </div>
  );
}
