import Link from "@/components/i18n/Link";
import { ProductCard } from "@/components/product/ProductCard";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { getI18n } from "@/lib/i18n/server";
import type { ProductCardData } from "@/lib/types";

interface ProductRowProps {
  products: ProductCardData[];
  eyebrow?: string;
  heading?: string;
  linkLabel?: string;
  linkHref?: string;
  /** Preload the first two images (only for the section right under the banner). */
  eager?: boolean;
}

/** A headed row/grid of product cards. Defaults render the "New in" section. */
export async function NewIn({ products, eyebrow, heading, linkLabel, linkHref = "/shop", eager = true }: ProductRowProps) {
  const { t } = await getI18n();
  return (
    <section className="content-wrap pb-16 md:pb-[110px]">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <Eyebrow>{eyebrow ?? t("Just landed")}</Eyebrow>
          <h2 className="m-0 font-display text-[clamp(36px,5vw,58px)] font-normal leading-none">{heading ?? t("New in")}</h2>
        </div>
        <Link href={linkHref} className="label-caps bg-gold-btn px-6 py-3.5 font-semibold text-ink transition hover:brightness-105 hover:saturate-150">
          {linkLabel ?? t("Shop all new in")}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
        {products.map((p, i) => (
          <ProductCard key={p.slug} product={p} priority={eager && i < 2} />
        ))}
      </div>
    </section>
  );
}
