import { Header } from "@/components/layout/Header";
import { getHomeSlides } from "@/lib/home-banners";
import { IMG } from "@/lib/images";
import { SHOP_SECTIONS, shopHref } from "@/lib/links";
import { safely } from "@/lib/safely";
import { getHiddenMenu } from "@/lib/shop-menu";
import type { HeroSlide } from "./hero-types";
import { HeroSlider } from "./HeroSlider";

/** Built-in slides, shown when no home banner is published in WordPress. Landscape campaign shots only: the banner is full-bleed. */
const SLIDES: HeroSlide[] = [
  {
    id: "simulation",
    layout: "centered",
    image: IMG.heroSail,
    alt: "Two men and a woman in Woodin prints in front of a white sail shape under a sunset sky",
    pos: "50% 30%",
    title: "Simulation",
    eyebrow: "Ready to wear · 2026",
    links: [
      { label: "Women", href: shopHref("women") },
      { label: "Men", href: shopHref("men") },
      { label: "Fabrics", href: shopHref("fabrics") },
      { label: "Explore now", href: shopHref() },
    ],
  },
  {
    id: "elegance",
    layout: "centered",
    image: IMG.womenPinkGreen,
    alt: "Two women in a pink print dress and a green print blouse against a golden sky",
    pos: "46% 30%",
    title: "Elegance",
    eyebrow: "Woodin Women",
    links: [
      { label: "Shop women", href: shopHref("women") },
      { label: "Shop all", href: shopHref() },
    ],
  },
  {
    id: "heritage",
    layout: "centered",
    image: IMG.menHeritage,
    alt: "Three men in heritage print shirts against a sky gradient",
    pos: "50% 30%",
    title: "Heritage",
    eyebrow: "Woodin Men",
    links: [
      { label: "Shop men", href: shopHref("men") },
      { label: "Shop all", href: shopHref() },
    ],
  },
  {
    id: "weekend",
    layout: "centered",
    image: IMG.menPatchworkHat,
    alt: "Two men in terracotta and green patchwork shirts, one in a straw hat",
    pos: "50% 30%",
    title: "The weekend shirt",
    eyebrow: "Shirts",
    links: [
      { label: "Shop men", href: shopHref("men") },
      { label: "Shop fabrics", href: shopHref("fabrics") },
    ],
  },
];

/** Home banner: a slider with the overlay Header layered on top. Slides come from WordPress, else the built-in ones. */
export async function Hero() {
  const custom = await safely(() => getHomeSlides());
  const hidden = await getHiddenMenu();
  // Built-in slides link to Men, Women and Fabrics: leave out the ones staff have hidden. (Slides made in WordPress are
  // left as written; a link to a hidden section still lands on the whole shop.)
  const builtIn = SLIDES.map((s) => (s.layout === "centered" ? { ...s, links: s.links.filter((l) => !SHOP_SECTIONS.some((sec) => hidden.includes(sec.key) && l.href === shopHref(sec.key))) } : s));
  const slides = custom && custom.length > 0 ? custom : builtIn;
  return (
    <section aria-label="Featured collections" className="relative h-[680px] overflow-hidden bg-espresso md:h-[min(960px,100dvh)] md:min-h-[640px]">
      <h1 className="sr-only">Woodin shop: wax-print ready-to-wear and fabrics</h1>
      <HeroSlider slides={slides} />
      <div className="absolute inset-x-0 top-0 z-20">
        <Header variant="overlay" />
      </div>
    </section>
  );
}
