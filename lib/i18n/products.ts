import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Product } from "@/lib/types";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { translateMany } from "./verbvo";

/**
 * Product names and descriptions in the visitor's language, through Verbvo.
 *
 * Only what is about to be shown is translated, after the catalogue has done its sorting and filtering on the English
 * (WooCommerce's names and categories stay as they are, since the shop's rules read them). Fabric names are collection
 * names and codes, so they are left alone.
 */

async function cached(strings: string[], locale: Locale, page?: string): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag("verbvo", `verbvo:${locale}`);
  return translateMany(strings, locale, page);
}

/** For lists (cards): the names only. */
export async function localizeProducts(products: Product[], locale: Locale): Promise<Product[]> {
  if (locale === DEFAULT_LOCALE) return products;
  // Sorted, so the same products in another order reuse the same cached answer.
  const names = [...new Set(products.filter((p) => p.kind !== "fabric").map((p) => p.title))].sort();
  if (names.length === 0) return products;
  const out = await cached(names, locale);
  const byName = new Map(names.map((name, i) => [name, out[i] || name]));
  return products.map((p) => (p.kind === "fabric" ? p : { ...p, title: byName.get(p.title) ?? p.title }));
}

/** For a product's own page: its name and descriptions. */
export async function localizeProduct(product: Product, locale: Locale): Promise<Product> {
  if (locale === DEFAULT_LOCALE) return product;
  const source = [product.kind === "fabric" ? "" : product.title, product.description, product.shortDescription];
  const [title, description, shortDescription] = await cached(source, locale, `/product/${product.slug}`);
  return {
    ...product,
    title: title || product.title,
    description: description || product.description,
    shortDescription: shortDescription || product.shortDescription,
  };
}
