export const isExternal = (href: string) => /^https?:\/\//.test(href);

/** Shop top-level sections. `cat` values used in /shop?cat=… */
export const SHOP_SECTIONS = [
  { key: "men", label: "Men", wcSlug: "mens-wear" },
  { key: "women", label: "Women", wcSlug: "ladies-wear" },
  { key: "fabrics", label: "Fabrics", wcSlug: "fabrics" },
  // Virtual section: ready-to-wear products tagged or named as T-shirts (no WooCommerce category of its own).
  { key: "tshirts", label: "T-Shirts", wcSlug: "t-shirts" },
] as const;

export type ShopSectionKey = (typeof SHOP_SECTIONS)[number]["key"];

export const shopHref = (cat?: ShopSectionKey, extra: Record<string, string> = {}) => {
  const qs = new URLSearchParams({ ...(cat ? { cat } : null), ...extra }).toString();
  return qs ? `/shop?${qs}` : "/shop";
};
