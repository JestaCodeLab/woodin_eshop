import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { normalizeCategory, normalizeProduct } from "./normalize";
import type {
  Category,
  Product,
  ProductPage,
  ProductQuery,
  WCCategory,
  WCProduct,
  WCVariation,
} from "./types";
import { wc } from "./orders";
import { ordersConfigured } from "./payments-config";

/**
 * Read-only catalogue client for the WooCommerce Store API.
 *
 * Caching: the raw fetches are `'use cache'` functions with a 300s revalidate window (ISR). With Cache Components enabled this replaces `export const revalidate`.
 * Tags: `products`, `product:<slug>`, `product-id:<id>`, `categories`.
 * The /api/revalidate webhook invalidates them when WooCommerce reports a change.
 *
 * Nothing here writes. Cart mutations live in lib/cart and never touch the live site.
 */

export class WooError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "WooError";
  }
}

export function getStoreUrl(): string {
  const raw = process.env.WC_STORE_URL?.trim();
  if (!raw) throw new WooError(500, "WC_STORE_URL is not set. Copy .env.example to .env.local.");
  return raw.replace(/\/+$/, "");
}

type Query = Record<string, string | number | boolean | undefined>;

function buildUrl(root: string, path: string, query: Query = {}): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") qs.set(k, String(v));
  const s = qs.toString();
  return `${getStoreUrl()}${root}${path}${s ? `?${s}` : ""}`;
}

async function getJson<T>(url: string): Promise<{ data: T; total: number; totalPages: number }> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "woodin-storefront" },
      // Cached server-side reads against a slow origin: be patient rather than fail the page.
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new WooError(502, `Could not reach ${new URL(url).host}`);
  }
  if (!res.ok) throw new WooError(res.status, `${new URL(url).host} responded ${res.status}`);
  const data = (await res.json()) as T;
  return {
    data,
    total: Number(res.headers.get("x-wp-total") ?? (Array.isArray(data) ? data.length : 0)),
    totalPages: Number(res.headers.get("x-wp-totalpages") ?? 1),
  };
}

/** Only what the UI reads. Trims the Store API payload by ~40% (descriptions, attributes, links…). */
const LIST_FIELDS = "id,name,slug,sku,type,extensions,permalink,short_description,prices,images,categories,tags,is_in_stock,low_stock_remaining";
const DETAIL_FIELDS = `${LIST_FIELDS},description,attributes`;

const store = (path: string, query?: Query) => buildUrl("/wp-json/wc/store/v1", path, query);

// ---------------------------------------------------------------------------
// Catalogue
//
// Layering rule (Next "use cache" deadlock): a cached function must NEVER call another cached
// function. Concurrent callers would await each other's in-flight cache fills across scopes.
// So the cached layer below only does raw fetches, and the public getters (not cached) combine
// them with the cached category tree and normalise in memory, which costs microseconds.
// ---------------------------------------------------------------------------

/** Cached: the category tree. */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("categories");

  const { data } = await getJson<WCCategory[]>(store("/products/categories", { per_page: 100 }));
  return data.map(normalizeCategory);
}

/** Cached: one raw page of products. */
async function fetchProductsRaw(query: ProductQuery) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("products");

  const page = Math.max(1, query.page ?? 1);
  const perPage = Math.min(100, Math.max(1, query.perPage ?? 12));
  const { data, total, totalPages } = await getJson<WCProduct[]>(
    store("/products", {
      category: query.category,
      page,
      per_page: perPage,
      orderby: query.orderby,
      order: query.order,
      search: query.search,
      stock_status: query.inStock ? "instock" : undefined,
      _fields: LIST_FIELDS,
    }),
  );
  return { data, total, totalPages, page, perPage };
}

/** Cached: one raw product by slug. */
async function fetchProductBySlugRaw(slug: string): Promise<WCProduct | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("products", `product:${slug}`);

  const { data } = await getJson<WCProduct[]>(store("/products", { slug, _fields: DETAIL_FIELDS }));
  return data[0] ?? null;
}

/** Cached: one raw product by exact SKU (null when there is none). */
async function fetchProductBySkuRaw(sku: string): Promise<WCProduct | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("products", `product-sku:${sku}`);

  const { data } = await getJson<WCProduct[]>(store("/products", { sku, _fields: DETAIL_FIELDS }));
  return data.find((p) => p.sku === sku) ?? null;
}

/** Cached: one raw product by id (null when it no longer exists). */
async function fetchProductByIdRaw(id: number): Promise<WCProduct | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("products", `product-id:${id}`);

  try {
    const { data } = await getJson<WCProduct>(store(`/products/${id}`, { _fields: DETAIL_FIELDS }));
    return data;
  } catch (e) {
    if (e instanceof WooError && e.status === 404) return null;
    throw e;
  }
}

/**
 * Cached: the options of a variable product (price, stock) from the authenticated REST API: the public Store API
 * does not list them reliably. Throws on failure so a failed read is never cached.
 */
async function fetchVariationsRaw(id: number): Promise<WCVariation[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("products", `product-id:${id}`);
  return wc<WCVariation[]>("GET", `/products/${id}/variations?per_page=50&_fields=id,price,stock_status,attributes`);
}

/** Options of a variable product; empty for any other product, or when they cannot be read. */
async function variationsOf(raw: WCProduct | null): Promise<WCVariation[]> {
  if (!raw || raw.type !== "variable" || !ordersConfigured()) return [];
  try {
    return await fetchVariationsRaw(raw.id);
  } catch (e) {
    console.error(`[catalogue] could not read the options of product ${raw.id}:`, e instanceof Error ? e.message : e);
    return [];
  }
}

export async function getProducts(query: ProductQuery = {}): Promise<ProductPage> {
  const [raw, categories] = await Promise.all([fetchProductsRaw(query), getCategories()]);
  return {
    items: raw.data.map((p) => normalizeProduct(p, categories)),
    total: raw.total,
    totalPages: raw.totalPages,
    page: raw.page,
    perPage: raw.perPage,
  };
}

export async function getProduct(slug: string): Promise<Product | null> {
  const [raw, categories] = await Promise.all([fetchProductBySlugRaw(slug), getCategories()]);
  return raw ? normalizeProduct(raw, categories, await variationsOf(raw)) : null;
}

export async function getProductBySku(sku: string): Promise<Product | null> {
  const [raw, categories] = await Promise.all([fetchProductBySkuRaw(sku), getCategories()]);
  return raw ? normalizeProduct(raw, categories, await variationsOf(raw)) : null;
}

export async function getProductById(id: number): Promise<Product | null> {
  const [raw, categories] = await Promise.all([fetchProductByIdRaw(id), getCategories()]);
  return raw ? normalizeProduct(raw, categories, await variationsOf(raw)) : null;
}

/** Other products from the same leaf category (the live catalogue has no "related" data). */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  if (!product.leafCategory) return [];
  const { items } = await getProducts({ category: product.leafCategory.slug, perPage: limit + 1 });
  return items.filter((p) => p.id !== product.id).slice(0, limit);
}
