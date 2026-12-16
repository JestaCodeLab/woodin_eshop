import { getI18n } from "@/lib/i18n/server";
import type { Product } from "@/lib/types";
import { GalleryView, type GalleryTile, type GallerySlide } from "./GalleryView";

/**
 * Four pictures: one large on top, three below. Clicking any opens it large in a viewer where the shopper can step through the
 * photos. When a product has fewer than four photos the spare tiles are close-ups of the print (zoomed crops of the first photo,
 * or the model wearing the print for fabrics), so the layout never has gaps.
 */
export async function ProductGallery({ product }: { product: Product }) {
  const { t } = await getI18n();
  const [main, ...rest] = product.images;
  if (!main) {
    return <div role="img" aria-label={t("No photo available")} className="aspect-[4/5] bg-sand" />;
  }

  // What the viewer steps through: real photos, plus the model shot for fabrics (placed second).
  const slides: GallerySlide[] = [{ src: main.src, alt: main.alt }];
  if (product.modelView) slides.push({ src: product.modelView.src, alt: product.modelView.alt });
  for (const i of rest) slides.push({ src: i.src, alt: i.alt });

  const photo = (i: number): GalleryTile | null => (slides[i] ? { slide: i, src: slides[i].src, alt: slides[i].alt, pos: i === 0 ? "50% 20%" : i === 1 && product.modelView ? product.modelView.pos : "50% 30%" } : null);

  const crops: GalleryTile[] = [
    { slide: 0, src: main.src, alt: t("Close-up of the print on {name}", { name: product.title }), pos: "50% 25%", zoom: 1.9 },
    { slide: 0, src: main.src, alt: t("Detail of {name}", { name: product.title }), pos: "35% 70%", zoom: 2.3 },
    { slide: 0, src: main.src, alt: t("Texture of {name}", { name: product.title }), pos: "75% 40%", zoom: 2.8 },
  ];
  // Real photos first, then a close-up for each tile that has no photo of its own.
  const thumbs: GalleryTile[] = [1, 2, 3].map((i) => photo(i) ?? crops[i - 1]);

  return <GalleryView main={photo(0)!} thumbs={thumbs} slides={slides} title={product.title} />;
}
