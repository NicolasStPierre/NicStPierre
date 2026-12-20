"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { addWishFromTmdb } from "@/lib/actions";

/** Ajoute un film à la wishlist depuis sa fiche cinéma : tu l'as vu en salle, tu le veux peut-être en disque. */
export function BoutonWishSalle({ tmdbId, dedans }: { tmdbId: number; dedans: boolean }) {
  const [ajoute, setAjoute] = useState(dedans);
  const [msg, setMsg] = useState("");
  const [, go] = useTransition();
  if (ajoute) return <Link href="/wishlist" className="flex min-h-12 items-center justify-center rounded-full border-2 border-trait text-base font-semibold">Dans ta wishlist ✓</Link>;
  return (
    <>
      <button type="button" onClick={() => go(async () => { const r = await addWishFromTmdb(tmdbId); if (r.error) setMsg("Impossible de l'ajouter."); else setAjoute(true); })}
        className="flex min-h-12 w-full items-center justify-center rounded-full border-2 border-trait bg-transparent text-base font-semibold text-white">Ajouter à ma wishlist</button>
      {msg && <div role="status" className="mt-2 text-center text-sm text-doux">{msg}</div>}
    </>
  );
}
