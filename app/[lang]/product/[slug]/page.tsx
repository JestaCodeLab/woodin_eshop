import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { BackLink } from "@/components/product/BackLink";
import { FabricCare } from "@/components/product/FabricCare";
import { InfoBlocks } from "@/components/product/InfoBlocks";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { Accordion, type AccordionItem } from "@/components/ui/Accordion";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { JsonLd } from "@/components/seo/JsonLd";
import { defaultFabricYards, freeDeliveryLabel, freeDeliveryThreshold, yardsLabel } from "@/lib/config";
import { sizeOptionsFor } from "@/lib/demo-stock";
import { OG_LOCALE, alternatesFor, localizeHref } from "@/lib/i18n/config";
import { localizeProduct, localizeProducts } from "@/lib/i18n/products";
import { getI18n } from "@/lib/i18n/server";
import { translateLabel, type Translate } from "@/lib/i18n/translate";
import { shopHref, type ShopSectionKey } from "@/lib/links";
import { toCardData } from "@/lib/normalize";
import { safely } from "@/lib/safely";
import { SITE_NAME, absoluteUrl, clip } from "@/lib/site";
import type { Product } from "@/lib/types";
import { getProduct, getRelatedProducts } from "@/lib/woocommerce";

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const found = await safely(() => getProduct(slug));
  const product = found && (await localizeProduct(found, locale));
  if (!product) return { title: t("Product not found"), robots: { index: false } };

  // A real price in the snippet lifts clicks; demo prices are placeholders and are never published.
  const price = product.price.amount !== null && !product.price.isDemo ? `${product.variations.length > 1 ? "From " : ""}${product.variations.length > 1 ? product.variations[0].price.formatted : product.price.formatted}. ` : "";
  const what = product.kind === "fabric" ? "Woodin print fabric" : "Woodin ready-to-wear";
  const description = clip(
    `${product.title}: ${what}, ${translateLabel(t, product.categoryLabel)}. ${price}${product.shortDescription || t("Pay with Mobile Money or card, and collect free in a Woodin store.")}`,
  );
  const canonical = `/product/${product.slug}`;
  const images = product.images[0] ? [{ url: product.images[0].src, alt: product.images[0].alt }] : [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Woodin: prints, ready-to-wear and fabrics" }];
  return {
    title: product.kind === "fabric" ? `${product.title} print fabric` : product.title,
    description,
    alternates: alternatesFor(canonical, locale),
    openGraph: { type: "website", siteName: SITE_NAME, locale: OG_LOCALE[locale], title: `${product.title} · Woodin`, description, url: localizeHref(canonical, locale), images },
    twitter: { card: "summary_large_image", title: `${product.title} · Woodin`, description, images: images?.map((i) => i.url) },
  };
}

function sectionOf(p: Product): ShopSectionKey | null {
  if (p.kind === "fabric") return "fabrics";
  if (p.categoryLabel.startsWith("Women")) return "women";
  if (p.categoryLabel.startsWith("Men")) return "men";
  return null;
}

function panelsFor(p: Product, t: Translate): AccordionItem[] {
  const items: AccordionItem[] = [
    { title: t("Description"), body: p.description || (p.kind === "fabric" ? t("Woodin print fabric, sold by the piece. Have it tailored your way.") : t("Woodin ready-to-wear, designed for those who wear their identity with confidence.")) },
    { title: t("Fabric & care"), body: <FabricCare /> },
    {
      title: t("Delivery & returns"),
      body: (
        <>
          <p className="m-0">{t("Return or exchange within 30 days with your receipt. No cash refunds.")}</p>
          <p className="mb-0 mt-3">
            <Link href="/returns" className="font-medium text-brown underline underline-offset-4">{t("Read our full returns policy")}</Link>
          </p>
        </>
      ),
    },
  ];
  if (p.kind === "rtw") items.push({ title: t("Size guide"), body: t("[Measurements table for XS to XL.]") });
  return items;
}

async function Related({ product }: { product: Product }) {
  const { t, locale } = await getI18n();
  const related = await safely(async () => localizeProducts(await getRelatedProducts(product, 4), locale));
  if (!related || related.length === 0) return null;
  return (
    <section className="content-standard pb-24 pt-20 md:pt-[88px]">
      <h2 className="m-0 mb-8 font-display text-[clamp(32px,4vw,44px)] font-normal">{t("You may also like")}</h2>
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
        {related.map((p) => (
          <ProductCard key={p.id} product={toCardData(p)} />
        ))}
      </div>
    </section>
  );
}

/** Google's "merchant listing" fields: the 30-day exchange policy (see /returns), exchange only, no cash refund. */
const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "GH",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 30,
  returnMethod: "https://schema.org/ReturnInStore",
  refundType: "https://schema.org/ExchangeRefund",
  merchantReturnLink: absoluteUrl("/returns"),
};

/** One offer, or one per option (4 yards, 6 yards) for a variable product. */
function offerFor(p: Product, url: string) {
  const base = { "@type": "Offer", priceCurrency: p.price.currency, itemCondition: "https://schema.org/NewCondition", hasMerchantReturnPolicy: RETURN_POLICY };
  const stock = (ok: boolean) => (ok ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
  if (p.variations.length > 1) {
    return {
      "@type": "AggregateOffer",
      priceCurrency: p.price.currency,
      lowPrice: (p.variations[0].price.amount ?? 0).toFixed(2),
      highPrice: (p.variations[p.variations.length - 1].price.amount ?? 0).toFixed(2),
      offerCount: p.variations.length,
      offers: p.variations.map((v) => ({ ...base, name: v.label, url, price: (v.price.amount ?? 0).toFixed(2), availability: stock(v.inStock) })),
    };
  }
  return { ...base, url, price: (p.variations[0]?.price.amount ?? p.price.amount ?? 0).toFixed(2), availability: stock(p.variations[0] ? p.variations[0].inStock : p.inStock) };
}

async function ProductContent({ params }: { params: PageProps<"/[lang]/product/[slug]">["params"] }) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const found = await getProduct(slug);
  if (!found) notFound();
  const product = await localizeProduct(found, locale);
  const freeOver = freeDeliveryThreshold() !== null ? freeDeliveryLabel() : undefined;
  const yards = product.yards ?? defaultFabricYards();

  const section = sectionOf(product);
  // Real options from WordPress (a T-shirt's sizes, a fabric's yards) replace the demo size picker.
  const sizes = product.variable ? [] : sizeOptionsFor(product);

  const url = absoluteUrl(localizeHref(`/product/${product.slug}`, locale));
  const crumbs = [
    { name: t("Home"), url: absoluteUrl(localizeHref("/", locale)) },
    { name: t("Shop"), url: absoluteUrl(localizeHref("/shop", locale)) },
    ...(section ? [{ name: t(section[0].toUpperCase() + section.slice(1)), url: absoluteUrl(localizeHref(shopHref(section), locale)) }] : []),
    { name: product.title, url },
  ];

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.title,
            sku: product.sku || undefined,
            url,
            image: product.images.map((i) => i.src),
            description: product.description || product.shortDescription || undefined,
            category: product.categoryLabel,
            brand: { "@type": "Brand", name: SITE_NAME },
            // Prices from the demo layer are placeholders, never published as real offers.
            ...(product.price.amount !== null && !product.price.isDemo
              ? {
                  offers: offerFor(product, url),
                }
              : null),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
          },
        ]}
      />
      <section className="content-standard pb-12 pt-6 md:pb-20">
        <div className="mb-2">
          <BackLink fallbackHref={section ? shopHref(section) : "/shop"} />
        </div>
        <nav aria-label={t("Breadcrumb")} className="label-caps mb-6 tracking-[0.16em] text-muted">
          <Link href="/" className="text-muted">{t("Home")}</Link> / <Link href="/shop" className="text-muted">{t("Shop")}</Link>
          {section ? (
            <>
              {" "}/ <Link href={shopHref(section)} className="text-muted">{t(section[0].toUpperCase() + section.slice(1))}</Link>
            </>
          ) : null}
        </nav>

        <div className="flex flex-wrap items-start gap-10 lg:gap-16">
          <div className="min-w-0 flex-[999_1_560px]">
            <ProductGallery product={product} />
          </div>

          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-[26px] lg:sticky lg:top-6">
            <div className="flex flex-col gap-2.5">
              {product.badge ? <Eyebrow className="tracking-[0.22em]">{t(product.badge)}</Eyebrow> : null}
              <h1 className="m-0 font-display text-[clamp(28px,3.4vw,40px)] font-normal leading-[1.05]">{product.title}</h1>
              <span className="text-[13px] text-muted">
                {translateLabel(t, product.categoryLabel)} · {product.sku ? t("Code {code}", { code: product.sku }) : null}
              </span>
              <span className="mt-1.5 text-2xl font-light">{product.variations.length > 1 && product.variations[0].price.amount !== product.variations[product.variations.length - 1].price.amount ? `From ${product.variations[0].price.formatted}` : product.variations[0]?.price.formatted ?? product.price.formatted}</span>
            </div>

            <PurchasePanel
              productId={product.id}
              title={product.title}
              priceLabel={product.price.formatted}
              inStock={product.inStock}
              sizes={sizes}
              sizesAreDemo
              threshold={freeDeliveryThreshold()}
              yardsLabel={product.kind === "fabric" && !product.variable ? (yards ? yardsLabel(yards) : undefined) : undefined}
              variable={product.variable}
              options={product.variations.map((v) => ({ attribute: v.attribute, value: v.value, label: v.label, priceLabel: v.price.formatted, inStock: v.inStock }))}
            />

            <InfoBlocks freeOver={freeOver} />
            <div id="size-guide">
              <Accordion items={panelsFor(product, t)} />
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <Related product={product} />
      </Suspense>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" className="content-standard flex flex-wrap gap-10 py-10">
      <div className="aspect-[4/5] min-w-0 flex-[999_1_560px] animate-pulse bg-sand" />
      <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-4">
        <div className="h-12 w-3/4 animate-pulse bg-sand" />
        <div className="h-5 w-1/2 animate-pulse bg-sand" />
        <div className="h-[60px] animate-pulse bg-sand" />
      </div>
    </div>
  );
}

export default function ProductPage(props: PageProps<"/[lang]/product/[slug]">) {
  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<ProductSkeleton />}>
          <ProductContent params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
