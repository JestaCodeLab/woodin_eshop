import type { MetadataRoute } from "next";
import { getSectionProducts } from "@/lib/catalogue";
import { localizeHref } from "@/lib/i18n/config";
import { getAllPostSlugs } from "@/lib/journal";
import { shopHref } from "@/lib/links";
import { safely } from "@/lib/safely";
import { getHiddenMenu } from "@/lib/shop-menu";
import { SITE_URL, absoluteUrl } from "@/lib/site";

/** Tells search engines about the French version of each page. */
const withFrench = (entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap =>
  entries.map((e) => {
    const path = e.url.slice(SITE_URL.length);
    return { ...e, alternates: { languages: { en: e.url, fr: absoluteUrl(localizeHref(path, "fr")) } } };
  });

/**
 * Home, shop sections, the store locator and every product. If the store is unreachable the
 * sitemap still lists the static pages rather than failing. Cart, checkout and the API are left out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hidden = await getHiddenMenu();
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/shop"), changeFrequency: "daily", priority: 0.9 },
    ...(["men", "women", "fabrics", "tshirts"] as const)
      .filter((k) => !hidden.includes(k))
      .map((k) => ({ url: absoluteUrl(shopHref(k)), changeFrequency: "daily" as const, priority: 0.8 })),
    ...(hidden.includes("insights") ? [] : [{ url: absoluteUrl("/insights"), changeFrequency: "weekly" as const, priority: 0.6 }]),
    ...(hidden.includes("stores") ? [] : [{ url: absoluteUrl("/stores"), changeFrequency: "monthly" as const, priority: 0.5 }]),
    { url: absoluteUrl("/faqs"), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: absoluteUrl("/shipping"), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: absoluteUrl("/returns"), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: absoluteUrl("/about"), changeFrequency: "yearly" as const, priority: 0.5 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly" as const, priority: 0.2 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly" as const, priority: 0.2 },
  ];

  const products = (await safely(() => getSectionProducts())) ?? [];
  const posts = (await safely(() => getAllPostSlugs())) ?? [];
  return withFrench([
    ...pages,
    ...posts.map((p) => ({
      url: absoluteUrl(`/insights/${p.slug}`),
      lastModified: p.date,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    ...products.map((p) => ({
      url: absoluteUrl(`/product/${p.slug}`),
      // Lets product photos appear in image search.
      ...(p.images[0] ? { images: [p.images[0].src] } : null),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ]);
}
