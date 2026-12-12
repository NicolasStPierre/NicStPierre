const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export const duree = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;

export const dateFr = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MOIS[m - 1]} ${y}`;
};

export const annee = (iso: string) => Number(iso.slice(0, 4));

export const nombre = (n: number, decimales = 0) =>
  n
    .toFixed(decimales)
    .replace(".", ",")
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const dollars = (n: number) => `${nombre(n)} $`;

export const etoiles = (note: number) => "★".repeat(Math.floor(note)) + (note % 1 ? "½" : "");

export const accentFr = (iso: string) => iso;

export const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** « 28 $ », « 28,50 » → 28.5 ; vide → null. */
export function parsePrix(s: string): number | null {
  const m = s.replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

