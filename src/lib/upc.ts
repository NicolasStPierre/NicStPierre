import "server-only";

interface UpcItem { title?: string; brand?: string }

/** Code-barres vers produit. Avec UPCITEMDB_KEY : offre payante. Sans clé : point d'accès d'essai gratuit (limité par jour). */
export async function lookupUpc(code: string): Promise<{ title: string; brand: string | null } | null> {
  const key = process.env.UPCITEMDB_KEY;
  const url = key ? "https://api.upcitemdb.com/prod/v1/lookup" : "https://api.upcitemdb.com/prod/trial/lookup";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key) { headers.user_key = key; headers.key_type = "3scale"; }
  const res = await fetch(`${url}?upc=${encodeURIComponent(code)}`, { headers, cache: "no-store" });
  if (res.status === 404) return null;
  if (res.status === 429) throw new Error("limite");
  if (!res.ok) throw new Error(`UPCitemdb ${res.status}`);
  const data = (await res.json()) as { code?: string; items?: UpcItem[] };
  const item = data.items?.find((i) => i.title);
  return item?.title ? { title: item.title, brand: item.brand ?? null } : null;
}
