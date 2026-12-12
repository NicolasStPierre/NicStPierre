import { parseCsv } from "./csv";

/** Une entrée Letterboxd (une ligne du journal : un film vu à une date, avec ou sans note). */
export interface LbEntry {
  tmdbId: number | null; // présent dans le flux RSS, absent des fichiers d'export
  title: string;
  year: number | null;
  rating: number | null;
  watchedOn: string | null; // AAAA-MM-JJ
  rewatch: boolean;
  guid: string | null;
  publishedAt: string | null; // ISO
  kind: "rss" | "diary" | "ratings" | "watched";
}

const entities = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()];
  });

const tag = (item: string, name: string) => {
  const m = item.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return m ? entities(m[1]).trim() : null;
};

const note = (v: string | null | undefined) => {
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0.5 && n <= 5 ? Math.round(n * 2) / 2 : null;
};
const iso = (d: string | undefined) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);
const an = (v: string | null | undefined) => (v && /^\d{4}$/.test(v) ? Number(v) : null);

/** Flux RSS Letterboxd : garde les films (visionnements et avis), ignore les listes. */
export function parseRss(xml: string): LbEntry[] {
  const out: LbEntry[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tmdb = tag(item, "tmdb:movieId");
    const title = tag(item, "letterboxd:filmTitle");
    if (!tmdb || !title) continue; // liste ou entrée sans film
    const pub = tag(item, "pubDate");
    out.push({
      tmdbId: Number(tmdb), title, year: an(tag(item, "letterboxd:filmYear")),
      rating: note(tag(item, "letterboxd:memberRating")), watchedOn: iso(tag(item, "letterboxd:watchedDate") ?? undefined),
      rewatch: tag(item, "letterboxd:rewatch") === "Yes", guid: tag(item, "guid"),
      publishedAt: pub && !Number.isNaN(Date.parse(pub)) ? new Date(pub).toISOString() : null, kind: "rss",
    });
  }
  return out;
}

/** Fichiers d'export : diary.csv (date de visionnement, revoyure), ratings.csv (note seule), watched.csv (vu, sans date). */
export function parseExport(kind: "diary" | "ratings" | "watched", text: string): LbEntry[] {
  return parseCsv(text)
    .filter((r) => r["Name"])
    .map((r) => ({
      tmdbId: null, title: r["Name"], year: an(r["Year"]),
      rating: kind === "watched" ? null : note(r["Rating"]),
      watchedOn: kind === "diary" ? iso(r["Watched Date"]) : null,
      rewatch: kind === "diary" && r["Rewatch"] === "Yes",
      guid: r["Letterboxd URI"] || null, publishedAt: null, kind,
    }));
}

/** Reconnaît le type d'un fichier d'export d'après son en-tête. */
export function detectExport(text: string): "diary" | "ratings" | "watched" | null {
  const head = text.replace(/^﻿/, "").split(/\r?\n/, 1)[0] ?? "";
  if (head.includes("Watched Date")) return "diary";
  if (head.includes("Rating")) return "ratings";
  if (head.includes("Name") && head.includes("Letterboxd URI")) return "watched";
  return null;
}
