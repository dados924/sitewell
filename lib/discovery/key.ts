/** Normalized identity for a business, shared across providers. Powers Fair-Pitch Lock and de-duplication. */
export function domainOf(url?: string | null): string {
  if (!url) return "";
  try { return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
}
export function normName(name: string) {
  return name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
}
export function placeKey(p: { name: string; website?: string | null; lat?: number | null; lng?: number | null }) {
  const d = domainOf(p.website);
  if (d) return `d:${d}`;
  const cell = p.lat != null && p.lng != null ? `${p.lat.toFixed(3)},${p.lng.toFixed(3)}` : "x";
  return `n:${normName(p.name)}@${cell}`;
}
