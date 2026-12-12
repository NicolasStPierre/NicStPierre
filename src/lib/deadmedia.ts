import { parseCsv } from "./csv";
import type { Format } from "./types";

export interface DeadRow {
  title: string; director: string; year: number | null; format: Format; upc: string | null;
  price: number | null; addedOn: string | null; steelbook: boolean; edition: string; region: string;
}

/** Export Dead Media : ne garde que les Blu-ray et les 4K UHD (les DVD et les séries sont ignorés). */
export function parseDeadMedia(text: string): { rows: DeadRow[]; ignores: { dvd: number; tv: number } } {
  const all = parseCsv(text);
  const ignores = { dvd: 0, tv: 0 };
  const rows: DeadRow[] = [];
  for (const r of all) {
    if (r["Format"] !== "Blu-ray" && r["Format"] !== "4K UHD") { if (r["Format"] === "DVD") ignores.dvd++; continue; }
    if (r["Media Type"] === "tv") { ignores.tv++; continue; }
    const price = r["Purchase Price"] === "" ? null : Number(r["Purchase Price"]);
    rows.push({
      title: r["Title"], director: r["Director"], year: /^\d{4}$/.test(r["Year"]) ? Number(r["Year"]) : null,
      format: r["Format"] as Format, upc: r["UPC"] || null, price: price !== null && Number.isFinite(price) ? price : null,
      addedOn: /^\d{4}-\d{2}-\d{2}/.test(r["Date Added"]) ? r["Date Added"].slice(0, 10) : null,
      steelbook: r["Steelbook"] === "Yes", edition: r["Edition"], region: r["Region"],
    });
  }
  return { rows, ignores };
}
