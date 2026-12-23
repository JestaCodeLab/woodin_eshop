import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { DEFAULT_LOCALE, type Locale } from "./i18n/config";
import { getStoreUrl } from "./woocommerce";
import { fetchWoodinRoute } from "./wp-image";

/**
 * Shop-page banners (two slides each for Men, Women and Fabrics), managed in WordPress under
 * "Shop banners" (wordpress/woodin-shop-banners.php) and read from /wp-json/woodin/v1/banners.
 * Read-only. Anything missing or malformed just means no banner: a failure never breaks the shop page.
 */

export type BannerSection = "men" | "women" | "fabrics";

/** A site path ("/shop?cat=men") or an https URL. Anything else (javascript:, //host, http:) is dropped. */
const safeHref = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (/^\/(?![/\\])/.test(v) || /^https:\/\//i.test(v) ? v : ""));

const bannerSchema = z.object({
  id: z.number(),
  section: z.enum(["men", "women", "fabrics"]),
  heading: z.string().trim().min(1).max(240),
  badge: z.string().trim().max(120).default(""),
  eyebrow: z.string().trim().max(120).default(""),
  text: z.string().trim().max(480).default(""),
  ctaLabel: z.string().trim().max(120).default(""),
  ctaUrl: safeHref.default(""),
  linkLabel: z.string().trim().max(120).default(""),
  linkUrl: safeHref.default(""),
  image: z.object({
    url: z.string().url(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string().default(""),
  }),
  /** Phone version (a separate upload, or the desktop photo cropped tall). Falls back to the desktop image. */
  mobileImage: z
    .object({ url: z.string().url(), width: z.number().int().positive(), height: z.number().int().positive() })
    .nullish(),
});

export type ShopBanner = z.infer<typeof bannerSchema>;

/** Cached: every published banner. Tag `banners`. */
async function fetchBannersRaw(locale: Locale): Promise<unknown[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("banners");

  const data = await fetchWoodinRoute("banners", locale);
  return Array.isArray(data) ? data : [];
}

/** The (up to two) banner slides for a shop section. Empty when none are set up. */
export async function getShopBanners(section: BannerSection, locale: Locale = DEFAULT_LOCALE): Promise<ShopBanner[]> {
  const raw = await fetchBannersRaw(locale);
  // next/image only optimises images from the store's own /wp-content/uploads/ (see next.config.ts).
  const host = new URL(getStoreUrl()).host;
  const out: ShopBanner[] = [];
  for (const item of raw) {
    const parsed = bannerSchema.safeParse(item);
    if (!parsed.success || parsed.data.section !== section) continue;
    const ours = (u: string) => {
      const x = new URL(u);
      return x.host === host && x.pathname.startsWith("/wp-content/uploads/");
    };
    if (!ours(parsed.data.image.url)) continue;
    // A phone image from elsewhere is ignored, not fatal: the desktop image is used instead.
    if (parsed.data.mobileImage && !ours(parsed.data.mobileImage.url)) parsed.data.mobileImage = null;
    out.push(parsed.data);
  }
  return out.slice(0, 2);
}
