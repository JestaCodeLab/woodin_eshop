import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { getStoreUrl } from "@/lib/woocommerce";

/**
 * What the shop team changed in WordPress under "Translations" (wordpress/woodin-translations.php).
 * Read-only, cached 5 minutes. If the plugin is missing or WordPress is down, the built-in text is used.
 */
const dict = z.record(z.string(), z.string()).catch({});
const schema = z.object({
  en: dict,
  fr: dict,
  settings: z.object({ french: z.boolean(), welcome: z.boolean() }).catch({ french: true, welcome: true }),
});

export type Overrides = z.infer<typeof schema>;

const NONE: Overrides = { en: {}, fr: {}, settings: { french: true, welcome: true } };

export async function getOverrides(): Promise<Overrides> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("translations");

  try {
    const root = getStoreUrl();
    // The pretty URL first; `?rest_route=` works on sites where /wp-json/ routing is off.
    for (const url of [`${root}/wp-json/woodin/v1/translations`, `${root}/?rest_route=/woodin/v1/translations`]) {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) continue;
      const parsed = schema.safeParse(await res.json());
      if (parsed.success) return parsed.data;
    }
  } catch {
    // fall through to the built-in text
  }
  return NONE;
}
