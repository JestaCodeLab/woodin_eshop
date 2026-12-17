import { connection } from "next/server";
import type { FabricTile } from "@/components/home/fabrics-types";
import { FabricsBand } from "@/components/home/FabricsBand";
import { NewIn } from "@/components/home/NewIn";
import { NewInTabs, type NewInTab } from "@/components/home/NewInTabs";
import { ShopTheLook } from "@/components/home/ShopTheLook";
import { SHOP_THE_LOOK_SKUS } from "@/data/home";
import { DEFAULT_FABRICS_CONTENT, getHomeFabrics } from "@/lib/home-fabrics";
import { getI18n } from "@/lib/i18n/server";
import { shopHref } from "@/lib/links";
import { toCardData } from "@/lib/normalize";
import { safely } from "@/lib/safely";
import { getHiddenMenu } from "@/lib/shop-menu";
import { getProductBySku, getProducts } from "@/lib/woocommerce";

/**
 * Data-driven Home sections. Each one is independent: if the store is unreachable the
 * section renders nothing and the rest of the page still loads.
 */

/** Fisher-Yates: a fresh random order on every call. */
function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * "New in": a carousel per tab of the newest products, shuffled again on every page load (four show at a time, the arrows reveal the rest).
 * The pool is the 6 newest fabrics (the fabrics row further down starts at the 7th, so nothing repeats) and the 8 newest garments.
 * `connection()` makes just this section render per request (the product data underneath stays cached for 5 minutes).
 */
export async function NewInSection() {
  await connection();
  const { t } = await getI18n();
  const hidden = await getHiddenMenu();
  const [fabricsPool, rtwPool] = await Promise.all([
    hidden.includes("fabrics") ? null : safely(() => getProducts({ category: "fabrics", perPage: 6 })),
    safely(() => getProducts({ category: "ready-to-wear", perPage: 8 })),
  ]);
  const fabrics = fabricsPool && { items: shuffled(fabricsPool.items) };
  const rtw = rtwPool && { items: shuffled(rtwPool.items) };
  // Ready to wear is the default (first) tab. If one list fails to load, show the other alone.
  const tabs = [
    rtw?.items.length && {
      id: "rtw",
      label: t("Ready to wear"),
      products: rtw.items.map(toCardData),
    },
    fabrics?.items.length && {
      id: "fabrics",
      label: t("Fabrics"),
      products: fabrics.items.map(toCardData),
    },
  ].filter((tab): tab is NewInTab => !!tab);
  if (tabs.length === 0) return null;
  return <NewInTabs tabs={tabs} />;
}

/** A row of fabrics (the products themselves), without repeating the ones already shown in "New in" or the fabrics band. */
export async function FabricsProductsSection() {
  if ((await getHiddenMenu()).includes("fabrics")) return null;
  const { t } = await getI18n();
  const page = await safely(() => getProducts({ category: "fabrics", perPage: 14 }));
  // The first four are the "New in" tab and the next two can be the tiles in the fabrics band further down.
  const items = (page?.items ?? []).slice(6, 14);
  if (items.length === 0) return null;
  return (
    <NewIn
      products={items.map(toCardData)}
      eyebrow={t("Fabrics")}
      heading={t("Our fabrics")}
      linkLabel={t("Shop fabrics")}
      linkHref={shopHref("fabrics")}
      eager={false}
    />
  );
}

/** Men's wear, without repeating the pieces already shown in "New in" above it. */
export async function MenSection() {
  if ((await getHiddenMenu()).includes("men")) return null;
  const { t } = await getI18n();
  const [newIn, men] = await Promise.all([
    safely(() => getProducts({ category: "ready-to-wear", perPage: 4 })),
    safely(() => getProducts({ category: "mens-wear", perPage: 16 })),
  ]);
  if (!men) return null;
  const shown = new Set((newIn?.items ?? []).map((p) => p.id));
  // WooCommerce files some products under both Men's and Ladies wear: keep the ones meant for men (unisex included).
  const items = men.items.filter((p) => !shown.has(p.id) && p.audience !== "women").slice(0, 8);
  if (items.length === 0) return null;
  return (
    <NewIn
      products={items.map(toCardData)}
      eyebrow={t("Men")}
      heading={t("Men's wear")}
      linkLabel={t("Shop men")}
      linkHref={shopHref("men")}
      eager={false}
    />
  );
}

export async function ShopTheLookSection() {
  if ((await getHiddenMenu()).includes("men")) return null; // the look is men's polos
  const found = await safely(() => Promise.all(SHOP_THE_LOOK_SKUS.map((sku) => getProductBySku(sku))));
  const items = (found ?? []).filter((p) => p !== null).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.categoryLabel,
    image: p.images[0]?.thumb ?? "",
    price: p.price.amount,
    priceLabel: p.price.formatted,
  }));
  if (items.length === 0) return null;
  return <ShopTheLook items={items} />;
}

export async function FabricsSection() {
  if ((await getHiddenMenu()).includes("fabrics")) return null;
  const { t } = await getI18n();
  const wp = await safely(() => getHomeFabrics());
  let tiles: FabricTile[] = wp?.tiles ?? [];
  if (tiles.length === 0) {
    // No tiles set up in WordPress: show two fabrics from the catalogue.
    const page = await safely(() => getProducts({ category: "fabrics", perPage: 2 }));
    tiles = (page?.items ?? []).map((p) => {
      const [collection, ...rest] = p.title.split(" · "); // "Tendresse De Woodin · 83000A-3"
      return { image: p.images[0]?.card ?? "", alt: t("{name} print", { name: p.title }), eyebrow: rest.length > 0 ? collection : t("Fabrics"), title: rest.length > 0 ? rest.join(" · ") : p.title, label: t("Shop now"), href: `/product/${p.slug}` };
    });
  }
  if (tiles.length === 0 && !wp) return null;
  return <FabricsBand content={wp?.content ?? DEFAULT_FABRICS_CONTENT} tiles={tiles} />;
}
