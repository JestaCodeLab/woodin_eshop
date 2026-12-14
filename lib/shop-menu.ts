import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { getSectionProducts } from "./catalogue";
import { getPosts } from "./journal";
import { SHOP_SECTIONS } from "./links";
import { safely } from "./safely";
import { getCategories, getStoreUrl } from "./woocommerce";

/**
 * Which menu items the shop shows. Staff choose in WordPress under "Shop menu" (wordpress/woodin-shop-menu.php):
 * Automatic (hidden when there is nothing to show), Always show, or Always hide. Read from /wp-json/woodin/v1/shop-menu.
 *
 * Anything that goes wrong (WordPress down, plugin missing, a failed lookup) means the item is SHOWN: a hiccup must
 * never remove a menu item.
 */

export const MENU_KEYS = ["men", "women", "fabrics", "tshirts", "insights", "stores"] as const;
export type MenuKey = (typeof MENU_KEYS)[number];

const mode = z.enum(["auto", "show", "hide"]).catch("auto");
// `.catch` also covers a missing key, so anything WordPress leaves out is Automatic.
const schema = z.object({ men: mode, women: mode, fabrics: mode, tshirts: mode, insights: mode, stores: mode });
type Modes = z.infer<typeof schema>;

const ALL_AUTO = Object.fromEntries(MENU_KEYS.map((k) => [k, "auto"])) as Modes;

/** Cached: the choices made in WordPress. Tag `shop-menu`. */
async function fetchModes(): Promise<Modes> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("shop-menu");

  const root = getStoreUrl();
  // The pretty URL first; `?rest_route=` works on sites where /wp-json/ routing is off.
  for (const url of [`${root}/wp-json/woodin/v1/shop-menu`, `${root}/?rest_route=/woodin/v1/shop-menu`]) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "woodin-storefront" }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) continue;
      const parsed = schema.safeParse(await res.json());
      if (parsed.success) return parsed.data;
    } catch {
      // try the next form
    }
  }
  return ALL_AUTO;
}

/** True when an Automatic item has nothing to show. */
async function isEmpty(key: MenuKey): Promise<boolean> {
  if (key === "stores") return false;
  if (key === "insights") {
    const data = await safely(() => getPosts({ page: 1 }));
    return data !== null && !data.featured && data.items.length === 0;
  }
  if (key === "tshirts") {
    const list = await safely(() => getSectionProducts("tshirts"));
    return list !== null && list.length === 0;
  }
  // Men, Women, Fabrics: the WooCommerce category counts (one cached request for all of them).
  const wcSlug = SHOP_SECTIONS.find((s) => s.key === key)?.wcSlug;
  const categories = await safely(() => getCategories());
  const found = categories?.find((c) => c.slug === wcSlug);
  return found !== undefined && found.count === 0;
}

/** The menu items to leave out. Not itself cached: it combines cached reads, which cost almost nothing once warm. */
export async function getHiddenMenu(): Promise<MenuKey[]> {
  const modes = (await safely(() => fetchModes())) ?? ALL_AUTO;
  const hidden = await Promise.all(
    MENU_KEYS.map(async (key) => (modes[key] === "hide" ? true : modes[key] === "show" ? false : await isEmpty(key).catch(() => false))),
  );
  return MENU_KEYS.filter((_, i) => hidden[i]);
}
