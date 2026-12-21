/** Ghana's 16 regions. The delivery partner (ShaQ Express) needs one per parcel. */
export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Western North",
  "Central",
  "Eastern",
  "Volta",
  "Oti",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
] as const;

export type GhanaRegion = (typeof GHANA_REGIONS)[number];

/**
 * WooCommerce's own region codes for Ghana. WordPress saves a code (e.g. "AA") instead of the name when staff edit an
 * address in the admin, and ShaQ only accepts the name ("No Region with name AA found" in UAT).
 */
const CODES: Record<string, GhanaRegion> = {
  AA: "Greater Accra", AH: "Ashanti", WP: "Western", WN: "Western North", CP: "Central", EP: "Eastern", TV: "Volta", OT: "Oti",
  NP: "Northern", SV: "Savannah", NE: "North East", UE: "Upper East", UW: "Upper West", BA: "Bono", BE: "Bono East", AF: "Ahafo",
};

/** A region as ShaQ wants it, from a name (any case) or a WooCommerce code ("AA", "GH-AA"). Null when it is neither. */
export function regionName(raw: string | undefined): GhanaRegion | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const byName = GHANA_REGIONS.find((r) => r.toLowerCase() === v.toLowerCase());
  if (byName) return byName;
  return CODES[v.replace(/^GH-/i, "").toUpperCase()] ?? null;
}
