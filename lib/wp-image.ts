import "server-only";
import { z } from "zod";
import { getStoreUrl } from "./woocommerce";

/** A photo from the WordPress media library, as the Woodin plugins describe it. */
export const wpImage = z.object({ url: z.string().url(), width: z.number().int().positive(), height: z.number().int().positive(), alt: z.string().default("") });

/** A site path ("/shop?cat=men") or an https URL. Anything else (javascript:, //host, http:) becomes "". */
export const safeHref = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (/^\/(?![/\\])/.test(v) || /^https:\/\//i.test(v) ? v : ""));

/** next/image only optimises photos from the store's own /wp-content/uploads/ (see next.config.ts). */
export function isStoreUpload(url: string): boolean {
  try {
    const u = new URL(url);
    return u.host === new URL(getStoreUrl()).host && u.pathname.startsWith("/wp-content/uploads/");
  } catch {
    return false;
  }
}

/** The WordPress REST routes of the Woodin plugins. The pretty URL first; `?rest_route=` works where /wp-json/ routing is off. */
export async function fetchWoodinRoute(route: string): Promise<unknown | null> {
  const root = getStoreUrl();
  for (const url of [`${root}/wp-json/woodin/v1/${route}`, `${root}/?rest_route=/woodin/v1/${route}`]) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(15_000) });
      if (res.ok) return await res.json();
    } catch {
      // try the next form
    }
  }
  return null;
}
