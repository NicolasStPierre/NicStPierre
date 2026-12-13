"use client";
import { useState, useTransition } from "react";
import { basculerSaisonVue } from "@/lib/actions";
import { duree } from "@/lib/format";
import type { Serie } from "@/lib/types";

/** Saisons du coffret en pastilles ; la saison choisie montre ses détails, et (pour Nicolas) se coche comme vue. */
export function SerieSaisons({ serie, invite }: { serie: Serie; invite: boolean }) {
  const dispo = serie.seasons.filter((s) => serie.owned.includes(s.n));
  const [cur, setCur] = useState(dispo[0]?.n ?? 0);
  const [vues, setVues] = useState<number[]>(serie.seen);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const s = dispo.find((x) => x.n === cur);
  const vue = vues.includes(cur);

  return (
    <div className="mx-5 lg:mx-0 mt-5 flex flex-col gap-3">
      <div className="text-lg font-semibold">Saisons</div>
      <div role="group" aria-label="Saisons" className="-mx-5 flex gap-2.5 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0 [scrollbar-width:none]">
        {dispo.map((x) => (
          <button key={x.n} aria-pressed={cur === x.n} onClick={() => setCur(x.n)} className={`min-h-12 min-w-14 flex-none rounded-full border-2 px-[18px] text-base font-bold ${cur === x.n ? "border-jaune bg-jaune text-encre" : "border-trait bg-transparent text-white"}`}>
            {x.n}{!invite && vues.includes(x.n) ? " ✓" : ""}
          </button>
        ))}
      </div>
      {s && (
        <div className="flex flex-col gap-1">
          <div className="text-base font-semibold">{s.episodes} épisodes · {duree(s.minutes)}</div>
          <div className="text-[15px] text-doux">{s.year ? `Saison ${s.n}, ${s.year}.` : `Saison ${s.n}.`}</div>
        </div>
      )}
      {!invite && s && (
        <button
          disabled={pending}
          onClick={() => start(async () => {
            const r = await basculerSaisonVue(serie.id, cur);
            if (r.error) return setMsg(r.error);
            setMsg(""); setVues(r.seen ?? []);
          })}
          className={`flex min-h-12 items-center justify-center rounded-full text-base font-bold disabled:opacity-60 ${vue ? "border-2 border-trait bg-transparent text-white" : "bg-orange text-encre"}`}
        >
          {vue ? "Saison vue · décocher" : "Marquer la saison comme vue"}
        </button>
      )}
      {msg && <div role="alert" className="text-sm text-clair">{msg}</div>}
    </div>
  );
}
