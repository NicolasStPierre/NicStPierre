import type { Accent } from "./types";

// [couleur, couleur foncée, texte posé dessus]
const MAP: Record<Accent, [string, string, string]> = {
  O: ["#ff7a33", "#d9601f", "#0c0910"],
  Y: ["#f3b61f", "#d09a10", "#0c0910"],
  B: ["#3f88c5", "#2f6aa0", "#0c0910"],
  D: ["#625c68", "#403b46", "#ffffff"],
};

export function look(accent: Accent) {
  const [a, b, fg] = MAP[accent];
  return { a, b, fg, grad: `linear-gradient(160deg,${a} 0%,${a} 55%,${b} 100%)` };
}

/** Couleur d'accent pour un anneau d'affiche (le gris neutre devient orange). */
export const ring = (accent: Accent) => MAP[accent === "D" ? "O" : accent][0];

/** Initiale du titre, sans l'article (Le Parrain devient P). */
export const letter = (title: string) =>
  (title.replace(/^(le|la|les|l'|un|une)\s*/i, "")[0] ?? title[0] ?? "?").toUpperCase();
