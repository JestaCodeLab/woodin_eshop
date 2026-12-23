import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { FeaturedSection, FeaturedTile } from "@/components/home/featured-types";
import { IMG } from "./images";
import { shopHref } from "./links";
import { DEFAULT_LOCALE, type Locale } from "./i18n/config";
import { fetchWoodinRoute, isStoreUpload, safeHref, wpImage } from "./wp-image";

/**
 * The "Featured looks" section of the home page, managed in WordPress under Home > Featured looks
 * (wordpress/woodin-home-featured.php) and read from /wp-json/woodin/v1/home-featured. Read-only.
 * Without WordPress (or for a tile with no photo chosen) the standard section below is used.
 */

export const DEFAULT_FEATURED_SECTION: FeaturedSection = { eyebrow: "Our styles", heading: "Featured looks", button: { label: "View more", href: shopHref() } };

/** Tall tile, wide tile, then the two small ones: the order they sit in the grid. */
export const DEFAULT_FEATURED_TILES: FeaturedTile[] = [
  { image: IMG.womanBoxyShirt, alt: "Woman in a yellow and red patchwork boxy shirt with a black fringe skirt", pos: "50% 30%", eyebrow: "Ready to wear", title: "Bold Fusion", label: "Discover more", href: shopHref() },
  { image: IMG.menHeritage, alt: "Three men in heritage print shirts against a sky gradient", pos: "50% 28%", eyebrow: "Men", title: "Heritage", label: "Shop now", href: shopHref("men") },
  { image: IMG.menPatchworkHat, alt: "Two men in terracotta and green patchwork shirts, one in a straw hat", pos: "50% 30%", eyebrow: "Shirts", title: "The weekend shirt", label: "Shop now", href: shopHref("men") },
  { image: IMG.womanShorts, alt: "Woman in a white tee and yellow patchwork paperbag shorts", pos: "50% 30%", eyebrow: "Women", title: "Elegance", label: "Shop now", href: shopHref("women") },
];

const text = (max: number) => z.string().trim().max(max * 2).default("");
const schema = z.object({
  eyebrow: text(60),
  heading: text(80),
  buttonLabel: text(40),
  buttonUrl: safeHref.default(""),
  tiles: z
    .array(
      z.object({
        image: wpImage.nullable().catch(null),
        focus: z.string().regex(/^\d{1,3}% \d{1,3}%$/).catch("50% 35%"),
        eyebrow: text(60),
        title: text(60),
        buttonLabel: text(40),
        url: safeHref.default(""),
      }),
    )
    .max(4)
    .default([]),
});

/** Cached: the raw section. Tag `home-featured`. */
async function fetchRaw(locale: Locale): Promise<unknown | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("home-featured");
  return fetchWoodinRoute("home-featured", locale);
}

export async function getHomeFeatured(locale: Locale = DEFAULT_LOCALE): Promise<{ section: FeaturedSection; tiles: FeaturedTile[] }> {
  const parsed = schema.safeParse(await fetchRaw(locale));
  if (!parsed.success) return { section: DEFAULT_FEATURED_SECTION, tiles: DEFAULT_FEATURED_TILES };
  const s = parsed.data;
  const d = DEFAULT_FEATURED_SECTION;
  return {
    section: {
      eyebrow: s.eyebrow,
      heading: s.heading || d.heading,
      button: s.buttonUrl ? { label: s.buttonLabel || d.button!.label, href: s.buttonUrl } : null,
    },
    tiles: DEFAULT_FEATURED_TILES.map((base, i) => {
      const t = s.tiles[i];
      if (!t) return base;
      const own = t.image && isStoreUpload(t.image.url) ? t.image : null; // otherwise the standard photo stays
      return {
        image: own ? own.url : base.image,
        alt: own ? own.alt || t.title : base.alt,
        pos: own ? t.focus : base.pos,
        eyebrow: t.eyebrow,
        title: t.title,
        label: t.buttonLabel || base.label,
        href: t.url || null,
      };
    }),
  };
}
