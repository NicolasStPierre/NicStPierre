import { notFound } from "next/navigation";
import { AffichePleine, Colonne, Colonnes, Etat, FicheTete, FormatDisque, Genre, Hero16x9, LigneDisque, Section, SousTitre, Synopsis } from "@/components/Fiche";
import { Footer } from "@/components/Footer";
import { SerieSaisons } from "@/components/SerieSaisons";
import { BackHeader } from "@/components/Ui";
import { getSerie } from "@/lib/data";
import { dateFr, dollars } from "@/lib/format";
import { estInvite } from "@/lib/profil";
import { episodesPossedes, integrale, minutesPossedees } from "@/lib/series";

const ligneCopie = (s: { purchased: string; priceKnown: boolean; price: number }) => (
  <>
    <LigneDisque k="Acheté le" v={dateFr(s.purchased)} />
    <LigneDisque k="Prix payé" v={s.priceKnown ? dollars(s.price) : "Non renseigné"} />
  </>
);

export default async function FicheSerie({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSerie((await params).id);
  if (!s) notFound();
  const invite = await estInvite();
  const nb = s.owned.length;
  const annees = s.firstYear ? (s.lastYear && s.lastYear !== s.firstYear ? `${s.firstYear}–${s.lastYear}` : `${s.firstYear}`) : "";
  const meta = [s.creator, annees, `${nb} saison${nb > 1 ? "s" : ""}${integrale(s) ? "" : ` sur ${s.seasons.length}`}`, `${episodesPossedes(s)} épisodes`].filter(Boolean).join(" · ");
  const h = Math.round(minutesPossedees(s) / 60);

  return (
    <>
      <BackHeader href="/" label="Mes séries" ariaLabel="Retour à l'accueil" />
      <FicheTete
        titre={s.title}
        poster={<AffichePleine titre={s.title} accent={s.accent} posterPath={s.posterPath} />}
        hero={<Hero16x9 titre={s.title} accent={s.accent} backdropPath={s.backdropPath} logoPath={s.logoPath} />}
        meta={meta}
        puces={<>{s.genres.slice(0, 3).map((g) => <Genre key={g}>{g}</Genre>)}<Etat ton="jaune">{integrale(s) ? "Intégrale" : `${nb} saison${nb > 1 ? "s" : ""}`} · {h} h</Etat></>}
        lateral={<SerieSaisons serie={s} invite={invite} />}
      >
        <Colonnes n={2}>
          <Colonne>
            <Synopsis texte={s.overview} />
            {!invite && (
              <Section titre="Ta copie" className="hidden lg:block">
                <div className="rounded-3xl bg-carte px-5 py-1 [&>div:first-child]:border-t-0">{ligneCopie(s)}</div>
              </Section>
            )}
          </Colonne>
          <Colonne>
            <Section titre={invite ? "Le coffret" : "Ton coffret"}>
              <div className="rounded-[28px] bg-bleu p-[22px] text-encre">
                <FormatDisque format={s.format} chips={[`${s.discsCount} disque${s.discsCount > 1 ? "s" : ""}`, integrale(s) ? "Intégrale" : null]} />
                <div className="mt-3.5">
                  <LigneDisque k="Contenu" v={integrale(s) ? `${nb} saisons sur ${nb}` : `Saison${nb > 1 ? "s" : ""} ${s.owned.join(", ")}`} />
                  {s.ratio && <LigneDisque k="Ratio" v={s.ratio} />}
                </div>
                {!invite && (
                  <div className="lg:hidden">
                    <SousTitre>Ta copie</SousTitre>
                    <div className="mt-1.5">{ligneCopie(s)}</div>
                  </div>
                )}
              </div>
            </Section>
          </Colonne>
        </Colonnes>
      </FicheTete>
      <Footer invite={invite} />
    </>
  );
}
