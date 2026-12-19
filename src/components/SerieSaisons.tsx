"use client";
import { useState, useTransition } from "react";
import { basculerSaisonVue } from "@/lib/actions";
import { duree } from "@/lib/format";
import { ptsSaison } from "@/lib/jeu";
import type { Serie } from "@/lib/types";

/** Panneau des saisons du coffret : pastilles, une ligne par saison, durée vue, et (pour Nicolas) « Marquer la saison comme vue ». */
export function SerieSaisons({ serie, invite }: { serie: Serie; invite: boolean }) {
  const dispo = serie.seasons.filter((s) => serie.owned.includes(s.n));
  const [cur, setCur] = useState(dispo.find((s) => !serie.seen.includes(s.n))?.n ?? dispo[0]?.n ?? 0);
  const [vues, setVues] = useState<number[]>(serie.seen);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const nbVues = dispo.filter((s) => vues.includes(s.n)).length;
  const minVues = dispo.filter((s) => vues.includes(s.n)).reduce((t, s) => t + s.minutes, 0);
  const minTotal = dispo.reduce((t, s) => t + s.minutes, 0);
  const vue = vues.includes(cur);
  const kicker = invite ? "Les saisons du coffret" : nbVues === dispo.length ? "Tes saisons · toutes vues" : `Tes saisons · ${nbVues} sur ${dispo.length} vue${nbVues > 1 ? "s" : ""}`;

  return (
    <section className="flex flex-col rounded-[28px] bg-orange p-[22px] text-encre">
      <div className="text-[13px] font-bold uppercase tracking-[.1em]">{kicker}</div>
      <div role="group" aria-label="Saisons" className="mt-4 flex flex-wrap gap-2.5">
        {dispo.map((x) => (
          <button key={x.n} type="button" aria-pressed={cur === x.n} aria-label={`Saison ${x.n}`} onClick={() => setCur(x.n)}
            className={`flex size-14 items-center justify-center rounded-full border-[3px] border-encre text-xl font-extrabold ${cur === x.n ? "bg-encre text-white" : "bg-transparent text-encre"}`}>
            {x.n}{!invite && vues.includes(x.n) ? " ✓" : ""}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {dispo.map((x) => (
          <div key={x.n} className="flex justify-between gap-3 border-t border-encre/25 py-[9px] text-[15px] leading-snug">
            <span className="font-medium">Saison {x.n} · {x.episodes} épisodes · {duree(x.minutes)}</span>
            {!invite && <b className="whitespace-nowrap font-extrabold">{vues.includes(x.n) ? `Vue ✓ · +${ptsSaison(x.minutes)} pts` : `+${ptsSaison(x.minutes)} pts`}</b>}
          </div>
        ))}
      </div>
      {!invite && (
        <div className="mt-3.5 rounded-[18px] bg-encre px-3.5 py-3 text-white">
          <div className="flex justify-between gap-2.5 text-[13px] text-doux"><span>Durée vue</span><span><b className="font-bold text-white">{duree(minVues)}</b> sur {duree(minTotal)}</span></div>
          <div className="mt-2 flex h-2.5 overflow-hidden rounded-md bg-trait"><i className="block h-2.5 bg-white" style={{ width: `${minTotal ? (minVues / minTotal) * 100 : 0}%` }} /></div>
        </div>
      )}
      {!invite && dispo.length > 0 && (
        <button
          type="button" disabled={pending}
          onClick={() => start(async () => {
            const r = await basculerSaisonVue(serie.id, cur);
            if (r.error) return setMsg(r.error);
            setMsg(""); setVues(r.seen ?? []);
          })}
          className={`mt-4 flex min-h-[52px] items-center justify-center rounded-full px-[18px] text-base font-bold disabled:opacity-60 ${vue ? "border-2 border-encre bg-transparent text-encre" : "bg-encre text-white"}`}
        >
          {vue ? `Saison ${cur} vue · décocher` : `Marquer la saison ${cur} comme vue · +${ptsSaison(dispo.find((x) => x.n === cur)?.minutes ?? 0)} pts`}
        </button>
      )}
      {msg && <div role="alert" className="mt-2 text-sm font-semibold">{msg}</div>}
    </section>
  );
}
