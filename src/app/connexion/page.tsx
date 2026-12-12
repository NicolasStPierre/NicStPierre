"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Title } from "@/components/Ui";
import { entrerInvite } from "@/lib/actions";
import { supabaseBrowser } from "@/lib/supabase/client";

function Formulaire() {
  const erreur = useSearchParams().get("erreur");
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"repos" | "envoi" | "envoye">("repos");

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setEtat("envoi");
    // Un seul compte : on ne crée jamais d'utilisateur ici.
    await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setEtat("envoye"); // même message dans tous les cas
  }

  return (
    <>
      <div className="px-5 lg:px-0 py-3"><Logo always /></div>
      <Title>Connexion</Title>
      <div className="mx-5 lg:mx-0 mt-2 text-base leading-normal text-doux">Entre ton courriel : je t'envoie un lien magique, sans mot de passe.</div>
      {erreur && <div role="alert" className="mx-5 lg:mx-0 mt-4 rounded-2xl bg-orange p-4 text-[15px] font-semibold text-encre">Ce lien n'a pas marché. Demande-en un nouveau.</div>}
      {etat === "envoye" ? (
        <div role="status" className="mx-5 lg:mx-0 mt-5 flex flex-col gap-2 rounded-3xl bg-carte p-5">
          <div className="text-lg font-semibold">Regarde ta boîte courriel</div>
          <div className="text-base leading-normal text-clair">Si ce compte existe, un lien vient de partir. Ouvre-le sur cet appareil.</div>
        </div>
      ) : (
        <form onSubmit={envoyer} className="mx-5 lg:mx-0 mt-5 flex flex-col gap-3">
          <label htmlFor="email" className="text-sm text-doux">Courriel</label>
          <input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" className="h-[52px] rounded-[14px] border-2 border-trait bg-carte px-3.5 text-[17px] text-white" />
          <button type="submit" disabled={etat === "envoi"} className="min-h-[52px] rounded-full border-0 bg-orange text-[17px] font-bold text-encre disabled:opacity-60">
            {etat === "envoi" ? "Envoi…" : "Envoyer le lien magique"}
          </button>
        </form>
      )}
      <div className="mx-5 lg:mx-0 mt-8 flex flex-col gap-3 rounded-3xl bg-carte p-5">
        <div className="text-lg font-semibold">Pas Nicolas ?</div>
        <div className="text-base leading-normal text-clair">Entre comme invité pour parcourir la collection : les titres, les affiches et les formats. Rien de personnel n'y apparaît.</div>
        <form action={entrerInvite}>
          <button type="submit" className="min-h-[52px] w-full rounded-full border-2 border-trait bg-transparent text-[17px] font-semibold text-white">Entrer comme invité</button>
        </form>
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense><Formulaire /></Suspense>;
}
