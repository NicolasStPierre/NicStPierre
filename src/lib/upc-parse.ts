export type FormatDetecte = "4K UHD" | "Blu-ray" | "DVD" | null;

export function detectFormat(titre: string): FormatDetecte {
  if (/\b4k\b|ultra\s*hd|\buhd\b/i.test(titre)) return "4K UHD";
  if (/blu[\s-]?ray|\bbd\b/i.test(titre)) return "Blu-ray";
  if (/\bdvd\b/i.test(titre)) return "DVD";
  return null;
}

/** « Blade Runner 2049 (4K Ultra HD + Blu-ray + Digital) » devient « Blade Runner 2049 », avec l'année si elle est entre parenthèses. */
export function nettoyerTitre(brut: string): { titre: string; annee: number | null } {
  const annee = brut.match(/[([]\s*((?:19|20)\d{2})\s*[)\]]/)?.[1];
  let t = brut
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/\b(4k|ultra\s*hd|uhd|blu[\s-]?ray|dvd|steelbook|digital(\s+(copy|hd|code))?|collector'?s?\s+edition|special\s+edition|limited\s+edition|anniversary\s+edition|widescreen|bilingual|combo\s+pack|region\s+free|bd)\b/gi, " ")
    .replace(/[+/]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–:,]+|[\s\-–:,]+$/g, "");
  if (!t) t = brut.trim();
  return { titre: t, annee: annee ? Number(annee) : null };
}

/** Le titre du produit parle-t-il d'une série (« Complete Series », « Seasons 1-5 », « Saison 2 »…) ? */
export const ressembleSerie = (brut: string) => /\b(complete\s+(series|collection)|the\s+complete|seasons?|saisons?|series|s[eé]rie|intégrale|integrale|box\s*set|tv\s+series)\b/i.test(brut);

/** Retire « Season 1-5 », « The Complete Series », « Saison 2 »… pour ne garder que le nom de la série. */
export function titreSerie(brut: string): string {
  const t = nettoyerTitre(brut).titre
    .replace(/\b(the\s+)?complete\s+(series|collection)\b/gi, " ")
    .replace(/\b(seasons?|saisons?)\s*\d+(\s*[-–à&,]\s*\d+)*/gi, " ")
    .replace(/\b(intégrale|integrale|box\s*set|tv\s+series|series|série|serie)\b/gi, " ")
    .replace(/\s+/g, " ").replace(/^[\s\-–:,]+|[\s\-–:,]+$/g, "");
  return t || nettoyerTitre(brut).titre;
}
