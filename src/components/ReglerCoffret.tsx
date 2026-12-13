"use client";
import { useState, useTransition } from "react";
import { reglerCoffret } from "@/lib/actions";

/** Nom du coffret, et case « le film principal n'est que le coffret ». */
export function ReglerCoffret({ discId, boxTitle, mainIsBox, titrePrincipal }: { discId: string; boxTitle: string; mainIsBox: boolean; titrePrincipal: string }) {
  const [nom, setNom] = useState(boxTitle);
  const [box, setBox] = useState(mainIsBox);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const enregistrer = () => start(async () => {
    const r = await reglerCoffret(discId, nom, box);
    setMsg(r.error ?? "Enregistré.");
  });
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-carte p-5">
      <div className="text-lg font-semibold">Réglages du coffret</div>
      <label className="flex flex-col gap-1.5 text-sm text-doux">Nom du coffret
        <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} placeholder={titrePrincipal} className="h-[50px] w-full rounded-2xl border-2 border-trait bg-fond px-4 text-[17px] text-white" />
      </label>
      <label className="flex min-h-11 items-start gap-3 text-[15px] leading-snug text-clair">
        <input type="checkbox" checked={box} onChange={(e) => setBox(e.target.checked)} className="mt-1 size-5 flex-none" />
        <span>« {titrePrincipal} » n'est pas un film à part : c'est le coffret lui-même. Ne pas l'afficher comme film.</span>
      </label>
      <button onClick={enregistrer} disabled={pending} className="min-h-11 rounded-full bg-orange px-5 text-[15px] font-bold text-encre disabled:opacity-60">Enregistrer</button>
      {msg && <div role="status" className="text-sm text-clair">{msg}</div>}
    </div>
  );
}
