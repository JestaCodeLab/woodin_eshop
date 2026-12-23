import "server-only";
import { z } from "zod";
import { decodeEntities } from "./format";
import { DEFAULT_LOCALE, type Locale } from "./i18n/config";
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

async function readRoute(route: string, query: string, timeoutMs: number): Promise<unknown | null> {
  const root = getStoreUrl();
  // The pretty URL first; `?rest_route=` works where /wp-json/ routing is off.
  for (const url of [`${root}/wp-json/woodin/v1/${route}${query ? `?${query}` : ""}`, `${root}/?rest_route=/woodin/v1/${route}${query ? `&${query}` : ""}`]) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return await res.json();
    } catch {
      // try the next form
    }
  }
  return null;
}

/** Translated text comes back with HTML's codes ("&amp;"); these fields are shown as plain text. */
function decodeAll(value: unknown): unknown {
  if (typeof value === "string") return decodeEntities(value);
  if (Array.isArray(value)) return value.map(decodeAll);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decodeAll(v)]));
  return value;
}

/**
 * The WordPress REST routes of the Woodin plugins. In another language the Verbvo plugin translates the answer
 * (wordpress/woodin-verbvo.php lists the fields); if that fails or is slow, the English is used.
 */
export async function fetchWoodinRoute(route: string, locale: Locale = DEFAULT_LOCALE): Promise<unknown | null> {
  if (locale !== DEFAULT_LOCALE) {
    const translated = await readRoute(route, `vbv_lang=${locale}`, 20_000);
    if (translated !== null) return decodeAll(translated);
  }
  return readRoute(route, "", 15_000);
}

const sizesSchema = z.array(
  z.object({
    media_details: z.object({
      sizes: z.record(z.string(), z.object({ width: z.number(), height: z.number(), filesize: z.number().optional(), source_url: z.string().url() })),
    }),
  }),
);

/**
 * The lightest of WordPress's own resized copies of a photo that still fills a box of `minWidth` x `minHeight` (cover-fit, so both
 * sides must reach it). Photos in the media library are often the full camera file (700 KB and up); WordPress already made smaller
 * copies when it was uploaded. Returns the original address when there is no suitable copy or the lookup fails.
 */
export async function lighterCopy(url: string, minWidth: number, minHeight: number): Promise<string> {
  try {
    const file = new URL(url).pathname.split("/").pop() ?? "";
    const slug = file.replace(/\.[a-z0-9]+$/i, "").replace(/-scaled$/, "");
    if (!slug) return url;
    const root = getStoreUrl();
    for (const endpoint of [`${root}/wp-json/wp/v2/media?slug=${encodeURIComponent(slug)}&_fields=media_details`, `${root}/?rest_route=/wp/v2/media&slug=${encodeURIComponent(slug)}&_fields=media_details`]) {
      const res = await fetch(endpoint, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
      if (!res?.ok) continue;
      const parsed = sizesSchema.safeParse(await res.json().catch(() => null));
      if (!parsed.success || !parsed.data[0]) return url;
      const fits = Object.values(parsed.data[0].media_details.sizes).filter((s) => s.width >= minWidth && s.height >= minHeight && s.filesize);
      fits.sort((a, b) => (a.filesize ?? 0) - (b.filesize ?? 0));
      return fits[0]?.source_url && isStoreUpload(fits[0].source_url) ? fits[0].source_url : url;
    }
  } catch {
    // keep the original
  }
  return url;
}
