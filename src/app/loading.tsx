/** Affiché tout de suite pendant qu'une page charge : la forme de l'accueil, sans contenu. */
export default function Loading() {
  const bloc = "animate-pulse rounded-[14px] bg-carte motion-reduce:animate-none";
  return (
    <div role="status" aria-label="Chargement" className="px-5 pt-4 lg:px-0">
      <div className={`${bloc} h-[50px] w-full lg:max-w-[520px]`} />
      <div className="mt-3.5 flex gap-2">
        {[120, 150, 110, 90].map((w) => <div key={w} className={`${bloc} h-11 flex-none !rounded-full`} style={{ width: w }} />)}
      </div>
      <div className={`${bloc} mt-4 aspect-[2/3] !rounded-[20px] lg:aspect-video lg:!rounded-3xl`} />
      <div className={`${bloc} mt-7 h-8 w-2/3`} />
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className={`${bloc} aspect-[2/3]`} />
        <div className="flex flex-col gap-2.5"><div className={`${bloc} aspect-video`} /><div className={`${bloc} aspect-video`} /></div>
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
