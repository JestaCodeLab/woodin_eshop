import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { FabricTile, FabricsContent } from "@/components/home/fabrics-types";
import { DEFAULT_LOCALE, type Locale } from "./i18n/config";
import { fetchWoodinRoute, isStoreUpload, safeHref, wpImage } from "./wp-image";

/**
 * The fabrics section of the home page, managed in WordPress under Home > Fabrics (wordpress/woodin-home-fabrics.php)
 * and read from /wp-json/woodin/v1/home-fabrics. Read-only. If WordPress or the plugin is unavailable the section uses the
 * standard wording below, and two fabrics from the catalogue for its tiles.
 */

export const DEFAULT_FABRICS_CONTENT: FabricsContent = {
  eyebrow: "Fabrics",
  heading: "The print is the story.",
  highlight: "story",
  text: "Shop Woodin prints by the piece and have them tailored your way. Every print online, with stock checked at your nearest store.",
  button: { label: "Shop fabrics", href: "/shop?cat=fabrics" },
};

const text = (max: number) => z.string().trim().max(max * 2).default("");
const schema = z.object({
  eyebrow: text(60),
  heading: text(100),
  highlight: text(40),
  text: text(300),
  buttonLabel: text(40),
  buttonUrl: safeHref.default(""),
  tiles: z
    .array(z.object({ image: wpImage, eyebrow: text(60), title: text(60), buttonLabel: text(40), url: safeHref.default("") }))
    .max(2)
    .default([]),
});

/** Cached: the raw section. Tag `home-fabrics`. */
async function fetchRaw(locale: Locale): Promise<unknown | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("home-fabrics");
  return fetchWoodinRoute("home-fabrics", locale);
}

/** The section as set up in WordPress, or null when WordPress has nothing to say (use the standard one). */
export async function getHomeFabrics(locale: Locale = DEFAULT_LOCALE): Promise<{ content: FabricsContent; tiles: FabricTile[] } | null> {
  const parsed = schema.safeParse(await fetchRaw(locale));
  if (!parsed.success) return null;
  const s = parsed.data;
  const d = DEFAULT_FABRICS_CONTENT;
  return {
    content: {
      eyebrow: s.eyebrow,
      heading: s.heading || d.heading,
      highlight: s.highlight,
      text: s.text,
      button: { label: s.buttonLabel || d.button.label, href: s.buttonUrl || d.button.href },
    },
    tiles: s.tiles
      .filter((t) => isStoreUpload(t.image.url))
      .map((t) => ({ image: t.image.url, alt: t.image.alt || t.title, eyebrow: t.eyebrow, title: t.title, label: t.buttonLabel || "Shop now", href: t.url || null })),
  };
}
