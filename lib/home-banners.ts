import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { HeroSlide } from "@/components/home/hero-types";
import { getStoreUrl } from "./woocommerce";

/**
 * Home banner slides, managed in WordPress under "Home banners" (wordpress/woodin-home-banners.php) and read from
 * /wp-json/woodin/v1/home-banners. Read-only. Anything missing or malformed just means no custom slides: the home
 * page then shows its built-in ones, and a failure never breaks the page.
 */

/** A site path ("/shop?cat=men") or an https URL. Anything else (javascript:, //host, http:) is dropped. */
const safeHref = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (/^\/(?![/\\])/.test(v) || /^https:\/\//i.test(v) ? v : ""));

const image = z.object({ url: z.string().url(), width: z.number().int().positive(), height: z.number().int().positive(), alt: z.string().default("") });
const focus = z.string().regex(/^\d{1,3}% \d{1,3}%$/).catch("50% 35%");
const text = (max: number) => z.string().trim().max(max).default("");

const centered = z.object({
  id: z.number(),
  layout: z.literal("centered"),
  image,
  focus,
  eyebrow: text(60),
  heading: z.string().trim().min(1).max(80),
  links: z.array(z.object({ label: z.string().trim().min(1).max(40), url: safeHref })).max(4).default([]),
});
const caption = z.object({
  id: z.number(),
  layout: z.literal("caption"),
  image,
  focus,
  eyebrow: text(60),
  heading: z.string().trim().min(1).max(80),
  text: text(240),
  links: z.array(z.object({ label: z.string().trim().min(1).max(40), url: safeHref })).max(1).default([]),
});
const panel = z.object({
  image,
  focus,
  sub: text(40),
  caption: text(60),
  linkLabel: text(40),
  linkUrl: safeHref.default(""),
});
const split = z.object({ id: z.number(), layout: z.literal("split"), panels: z.tuple([panel, panel]) });
const slideSchema = z.discriminatedUnion("layout", [centered, caption, split]);

/** Cached: the raw published slides. Tag `home-banners`. */
async function fetchRaw(): Promise<unknown[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("home-banners");

  const root = getStoreUrl();
  // The pretty URL first; `?rest_route=` works on sites where /wp-json/ routing is off.
  for (const url of [`${root}/wp-json/woodin/v1/home-banners`, `${root}/?rest_route=/woodin/v1/home-banners`]) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(15_000) });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data)) return data;
    } catch {
      // try the next form
    }
  }
  return [];
}

/** The slides set up in WordPress, ready for the slider. Empty when there are none (use the built-in slides). */
export async function getHomeSlides(): Promise<HeroSlide[]> {
  const raw = await fetchRaw();
  // next/image only optimises images from the store's own /wp-content/uploads/ (see next.config.ts).
  const host = new URL(getStoreUrl()).host;
  const ours = (u: string) => {
    const x = new URL(u);
    return x.host === host && x.pathname.startsWith("/wp-content/uploads/");
  };
  const link = (label: string, url: string) => (label && url ? { label, href: url } : null);

  const out: HeroSlide[] = [];
  for (const item of raw) {
    const parsed = slideSchema.safeParse(item);
    if (!parsed.success) continue;
    const s = parsed.data;
    const id = `wp-${s.id}`;

    if (s.layout === "split") {
      if (!s.panels.every((p) => ours(p.image.url))) continue;
      const [a, b] = s.panels.map((p) => ({
        image: p.image.url,
        alt: p.image.alt || p.caption,
        pos: p.focus,
        sub: p.sub,
        caption: p.caption,
        link: link(p.linkLabel, p.linkUrl),
      }));
      out.push({ id, layout: "split", panels: [a, b] });
      continue;
    }
    if (!ours(s.image.url)) continue;
    const common = { id, image: s.image.url, alt: s.image.alt || s.heading, pos: s.focus, eyebrow: s.eyebrow, title: s.heading };
    const links = s.links.flatMap((l) => (l.url ? [{ label: l.label, href: l.url }] : []));
    if (s.layout === "caption") out.push({ ...common, layout: "caption", text: s.text, cta: links[0] ?? null });
    else out.push({ ...common, layout: "centered", links });
  }
  return out;
}
