"use client";
import { useState, useTransition } from "react";
import { Poster } from "@/components/Poster";
import { addWishFromTmdb } from "@/lib/actions";
import type { Achat } from "@/lib/achats";
import { nombre } from "@/lib/format";

/** Films déjà vus qu'on ne possède pas : les meilleurs à acheter, d'après ta note et leur rejouabilité. */
export function AchatsSuggeres({ achats }: { achats: Achat[] }) {
  const [liste, setListe] = useState(achats);
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();
  if (!liste.length) return null;
  const ajouter = (a: Achat) => start(async () => {
    const r = await addWishFromTmdb(a.tmdbId);
    if (r.error) return setMsg(r.error);
    setMsg(""); setListe((l) => l.filter((x) => x.filmId !== a.filmId));
  });
  return (
    <section className="mt-8">
      <h2 className="mx-5 lg:mx-0 my-0 text-[22px] font-semibold">Les bons films à acheter</h2>
      <p className="mx-5 lg:mx-0 mt-1.5 mb-0 text-[15px] leading-snug text-doux">Des films que tu as déjà vus et aimés, et que tu reverrais. Classés selon l'indice d'achat : tes goûts, ta note et la rejouabilité.</p>
      <div className="mx-5 lg:mx-0 mt-3 flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:gap-4">
        {liste.map((a) => (
          <div key={a.filmId} className="flex items-center gap-3.5 rounded-[22px] bg-carte p-3.5">
            <Poster title={a.title} accent="B" posterPath={a.posterPath} sizes="64px" className="w-16 flex-none rounded-[10px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="text-lg font-semibold leading-tight">{a.title}</div>
              <div className="text-[13px] leading-snug text-doux">{[a.year || null, `Ta note ★ ${nombre(a.rating, 1)}`, a.gouts !== null ? `Goûts ${nombre(a.gouts, 1)}` : null, a.replay !== null ? `Rejouabilité ${nombre(a.replay, 1)}` : null].filter(Boolean).join(" · ")}</div>
              <div><button onClick={() => ajouter(a)} className="min-h-11 rounded-full bg-orange px-4 text-sm font-bold text-encre">Ajouter à la wishlist</button></div>
            </div>
            <div className="flex-none text-right"><div className="font-display text-4xl leading-none">{nombre(a.indice, 1)}</div><div className="text-xs text-doux">sur 10</div></div>
          </div>
        ))}
      </div>
      {msg && <div role="alert" className="mx-5 lg:mx-0 mt-2 text-sm text-clair">{msg}</div>}
    </section>
  );
}
