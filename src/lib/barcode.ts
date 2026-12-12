/** Un code GTIN (EAN-8, UPC-A, EAN-13, GTIN-14) est valide si son chiffre de contrôle est bon. Évite les lectures fausses de la caméra. */
export function validGtin(code: string): boolean {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const d = code.split("").map(Number);
  const check = d.pop()!;
  const sum = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** Variantes d'un même code (UPC-A de 12 chiffres, EAN-13 avec un 0 devant) pour retrouver un disque déjà scanné. */
export function variantes(code: string): string[] {
  const s = code.replace(/^0+/, "");
  return [...new Set([code, s, s.padStart(12, "0"), s.padStart(13, "0")])];
}
