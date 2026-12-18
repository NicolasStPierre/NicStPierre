import Link from "next/link";

/** Un film, un disque ou une page qui n'existe pas (ou plus). */
export default function IntrouvableAccueil() {
  return (
    <div className="mx-5 mt-8 flex flex-col gap-3.5 rounded-[28px] bg-carte p-6 lg:mx-0">
      <h1 className="m-0 font-display text-[38px] font-normal uppercase leading-none">Introuvable</h1>
      <p className="m-0 text-base leading-normal text-clair">Cette page n'existe pas, ou ce film n'est plus dans ta collection.</p>
      <Link href="/" className="flex min-h-[52px] items-center justify-center rounded-full bg-orange text-[17px] font-bold text-encre">Retour à l'accueil</Link>
    </div>
  );
}
