import { Footer } from "@/components/Footer";
import { Reglages } from "@/components/Reglages";
import { BackHeader, Title } from "@/components/Ui";
import { getSettings } from "@/lib/data";

export default async function Page() {
  const s = await getSettings();
  return (
    <>
      <BackHeader href="/" label="Réglages" ariaLabel="Retour à l'accueil" />
      <Title>Réglages</Title>
      <Reglages settings={s} />
      <Footer />
    </>
  );
}
