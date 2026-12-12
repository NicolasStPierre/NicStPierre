"use client";
import { useState, useTransition } from "react";
import { setRatio } from "@/lib/actions";

export function RatioEditor({ discId, ratio }: { discId: string; ratio: string }) {
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(ratio);
  const [shown, setShown] = useState(ratio);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  if (!edit)
    return (
      <span className="flex flex-wrap items-center justify-end gap-2">
        <span>{shown || "Non renseigné"}</span>
        <button onClick={() => setEdit(true)} className="min-h-11 rounded-full border-2 border-trait bg-transparent px-3 text-sm font-semibold text-white">Modifier</button>
      </span>
    );
  return (
    <form
      className="flex flex-col items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setRatio(discId, val);
          if (r.error) return setErr("Enregistrement impossible.");
          setShown(val.trim()); setErr(""); setEdit(false);
        });
      }}
    >
      <input value={val} onChange={(e) => setVal(e.target.value)} aria-label="Ratio d'image" placeholder="2,39:1" className="h-11 w-44 rounded-xl border-2 border-trait bg-fond px-3 text-base text-white" />
      <span className="flex gap-2">
        <button type="button" onClick={() => { setVal(shown); setEdit(false); }} className="min-h-11 rounded-full border-2 border-trait bg-transparent px-3 text-sm font-semibold text-white">Annuler</button>
        <button type="submit" disabled={pending} className="min-h-11 rounded-full border-0 bg-orange px-4 text-sm font-bold text-encre disabled:opacity-60">Enregistrer</button>
      </span>
      {err && <span role="alert" className="text-sm text-doux">{err}</span>}
    </form>
  );
}
