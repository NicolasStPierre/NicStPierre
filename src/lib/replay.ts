import Anthropic from "@anthropic-ai/sdk";

export interface FilmPourReplay { title: string; originalTitle?: string | null; year: number; director: string; genres: string[]; overview: string; runtime: number }
export interface Rejouabilite { score: number; note: string }

const MODELE = "claude-opus-5-5";

const SYSTEME = `Tu estimes la rejouabilité d'un film pour un cinéphile qui construit sa collection de Blu-ray et 4K UHD : à quel point on a envie de le revoir plusieurs fois (richesse de détails, mise en scène, ambiance, musique, plaisir de revisionnage, effet de surprise qui s'use ou non).
Réponds uniquement en JSON : "score" est un nombre de 0 à 10 (une décimale), "note" est une phrase en français québécois, 160 caractères maximum, qui justifie le score sans spoiler.`;

const SCHEMA = {
  type: "object",
  properties: { score: { type: "number" }, note: { type: "string" } },
  required: ["score", "note"],
  additionalProperties: false,
} as const;

export const cleApiPresente = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Valide strictement la réponse du modèle. */
export function lireRejouabilite(texte: string): Rejouabilite | null {
  try {
    const j = JSON.parse(texte) as { score?: unknown; note?: unknown };
    if (typeof j.score !== "number" || !Number.isFinite(j.score) || typeof j.note !== "string" || !j.note.trim()) return null;
    return { score: Math.round(Math.min(10, Math.max(0, j.score)) * 10) / 10, note: j.note.trim().slice(0, 220) };
  } catch {
    return null;
  }
}

/** Appel serveur uniquement. Retourne null sans clé, en cas de refus ou d'erreur. */
export async function estimerRejouabilite(f: FilmPourReplay, client?: Pick<Anthropic, "messages">): Promise<Rejouabilite | null> {
  if (!client && !cleApiPresente()) return null;
  const c = client ?? new Anthropic();
  const fiche = `Titre : ${f.title}${f.originalTitle && f.originalTitle !== f.title ? ` (${f.originalTitle})` : ""}\nAnnée : ${f.year}\nRéalisateur : ${f.director}\nGenres : ${f.genres.join(", ")}\nDurée : ${f.runtime} min\nSynopsis : ${f.overview}`;
  try {
    const r = await c.messages.create({
      model: MODELE,
      max_tokens: 4000,
      system: SYSTEME,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: fiche }],
    });
    if (r.stop_reason === "refusal") return null;
    const t = r.content.find((b) => b.type === "text");
    return t && t.type === "text" ? lireRejouabilite(t.text) : null;
  } catch {
    return null;
  }
}
