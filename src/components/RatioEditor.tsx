"use client";
import { useState, useTransition } from "react";
import { setRatio } from "@/lib/actions";

/** `sur="accent"` : posé sur une carte de couleur (texte encre) ; sinon sur fond sombre. */
export function RatioEditor({ discId, ratio, sur = "fond" }: { discId: string; ratio: string; sur?: "fond" | "accent" }) {
  const a = sur === "accent";
  const ghost = a ? "border-encre text-encre" : "border-trait text-white";
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(ratio);
  const [shown, setShown] = useState(ratio);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  if (!edit)
    return (
      <span className="flex flex-wrap items-center justify-end gap-2">
        <span>{shown || "Non renseigné"}</span>
        <button onClick={() => setEdit(true)} className={`min-h-11 rounded-full border-2 bg-transparent px-3 text-sm font-bold ${ghost}`}>Modifier</button>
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
      <input value={val} onChange={(e) => setVal(e.target.value)} aria-label="Ratio d'image" placeholder="2,39:1" className={`h-11 w-44 rounded-xl border-2 px-3 text-base text-white ${a ? "border-encre bg-encre" : "border-trait bg-fond"}`} />
      <span className="flex gap-2">
        <button type="button" onClick={() => { setVal(shown); setEdit(false); }} className={`min-h-11 rounded-full border-2 bg-transparent px-3 text-sm font-bold ${ghost}`}>Annuler</button>
        <button type="submit" disabled={pending} className={`min-h-11 rounded-full border-0 px-4 text-sm font-bold disabled:opacity-60 ${a ? "bg-encre text-white" : "bg-orange text-encre"}`}>Enregistrer</button>
      </span>
      {err && <span role="alert" className={`text-sm ${a ? "" : "text-doux"}`}>{err}</span>}
    </form>
  );
}
