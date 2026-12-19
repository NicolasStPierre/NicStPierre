"use client";
import { useEffect } from "react";

/** Une erreur dans une page : un message clair et un bouton pour réessayer, sans perdre la barre d'onglets. */
export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert" className="mx-5 mt-8 flex flex-col gap-3.5 rounded-[28px] bg-carte p-6 lg:mx-0">
      <h1 className="m-0 font-display text-[38px] font-normal uppercase leading-none">Oups</h1>
      <p className="m-0 text-base leading-normal text-clair">Quelque chose n'a pas fonctionné en chargeant cette page. Tes disques et tes points n'ont rien perdu.</p>
      <button onClick={() => retry()} className="flex min-h-[52px] items-center justify-center rounded-full border-0 bg-orange text-[17px] font-bold text-encre">Réessayer</button>
    </div>
  );
}
