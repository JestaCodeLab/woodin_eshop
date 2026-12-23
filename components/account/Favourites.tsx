import Link from "@/components/i18n/Link";
import { ProductCard } from "@/components/product/ProductCard";
import { localizeProducts } from "@/lib/i18n/products";
import { getI18n, getLocale } from "@/lib/i18n/server";
import { getSectionProducts } from "@/lib/catalogue";
import { toCardData } from "@/lib/normalize";
import type { ProductCardData } from "@/lib/types";
import { getProductById } from "@/lib/woocommerce";

/** Saved products as card data (newest first). Products that left the catalogue are skipped. */
export async function savedCards(ids: number[], limit: number): Promise<ProductCardData[]> {
  const products = await Promise.all(ids.slice(0, limit).map((id) => getProductById(id).catch(() => null)));
  return (await localizeProducts(products.filter((p) => p !== null), await getLocale())).map(toCardData);
}

/** A few pieces to browse when nothing is saved yet. */
export async function suggestionCards(limit = 3): Promise<ProductCardData[]> {
  const all = await getSectionProducts().catch(() => []);
  return (await localizeProducts(all.slice(0, limit), await getLocale())).map(toCardData);
}

export function CardGrid({ cards }: { cards: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-5 gap-y-8">
      {cards.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export async function EmptyHint() {
  const { t } = await getI18n();
  return (
    <p className="m-0 -mt-2 text-[15px] font-light text-body">
      {t("Tap the heart on any piece to save it here. A few pieces to start with:")}{" "}
      <Link href="/shop" className="text-brown underline">{t("Browse everything")}</Link>
    </p>
  );
}
