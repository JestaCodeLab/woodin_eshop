import Link from "@/components/i18n/Link";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { getHomeFeatured } from "@/lib/home-featured";
import { getLocale } from "@/lib/i18n/server";
import { SHOP_SECTIONS, shopHref } from "@/lib/links";
import { getHiddenMenu } from "@/lib/shop-menu";
import type { FeaturedTile } from "./featured-types";

type Kind = "feature" | "wide" | "small";

function LookTile({ tile, kind, className = "", sizes }: { tile: FeaturedTile; kind: Kind; className?: string; sizes: string }) {
  const feature = kind === "feature";
  const inner = (
    <>
      <CoverImage
        src={tile.image}
        alt={tile.alt}
        pos={tile.pos}
        sizes={sizes}
        className="transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <span
        aria-hidden="true"
        className={`absolute inset-0 ${
          feature ? "bg-[linear-gradient(0deg,rgba(26,18,14,0.66)_0%,rgba(26,18,14,0)_42%)]" : "bg-[linear-gradient(0deg,rgba(26,18,14,0.6)_0%,rgba(26,18,14,0)_50%)]"
        }`}
      />
      {tile.eyebrow ? (
        <span className={`relative font-medium uppercase text-[#e9c77f] ${feature ? "text-[13px] tracking-[0.32em]" : "text-xs tracking-[0.3em]"}`}>{tile.eyebrow}</span>
      ) : null}
      {tile.title ? (
        <span
          className={`relative mt-2.5 font-display leading-none ${
            feature ? "text-[clamp(44px,6vw,72px)]" : kind === "wide" ? "text-[clamp(34px,3.6vw,44px)]" : "text-[clamp(28px,2.6vw,34px)] leading-[1.05]"
          }`}
        >
          {tile.title}
        </span>
      ) : null}
      {tile.href ? (
        feature ? (
          <span className="relative mt-[26px] bg-gold-btn px-7 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-ink">{tile.label}</span>
        ) : (
          <span className="relative mt-4 bg-gold-btn px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink">{tile.label}</span>
        )
      ) : null}
    </>
  );
  const cls = `group relative flex flex-col items-start justify-end overflow-hidden bg-espresso text-white no-underline ${
    feature ? "p-6 md:p-14" : kind === "wide" ? "p-6 md:p-10" : "p-6 md:p-8"
  } ${className}`;
  return tile.href ? (
    <Link href={tile.href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/**
 * Full-width (8px gutters) editorial grid: one tall tile, one wide, two small. Set in WordPress (Home > Featured looks).
 * A tile that links to a section hidden under Shop > Menus is left out and the rest fill the grid.
 */
export async function FeaturedLooks() {
  const [{ section, tiles: all }, hidden] = await Promise.all([getHomeFeatured(await getLocale()), getHiddenMenu()]);
  const hiddenHrefs = SHOP_SECTIONS.filter((s) => hidden.includes(s.key)).map((s) => shopHref(s.key));
  const tiles = all.filter((t) => !t.href || !hiddenHrefs.includes(t.href));
  if (tiles.length === 0) return null;
  const [feature, wide, ...small] = tiles;

  return (
    <section aria-label={section.heading} className="pb-10 md:pb-16">
      <div className="content-wrap flex flex-wrap items-end justify-between gap-5 pb-9">
        <div className="flex flex-col gap-2.5">
          {section.eyebrow ? <Eyebrow className="tracking-[0.28em]">{section.eyebrow}</Eyebrow> : null}
          <h2 className="m-0 font-display text-[clamp(36px,5vw,58px)] font-normal leading-none">{section.heading}</h2>
        </div>
        {section.button ? (
          <Button href={section.button.href} variant="gold" className="max-md:hidden!">
            {section.button.label}
          </Button>
        ) : null}
      </div>

      <div className={`grid gap-2 px-2 ${wide ? "lg:grid-cols-2" : ""}`}>
        <LookTile tile={feature} kind="feature" sizes="(min-width: 1024px) 50vw, 100vw" className="h-[520px] md:h-[720px] lg:h-[900px]" />
        {wide ? (
          <div className="flex flex-col gap-2">
            <LookTile tile={wide} kind="wide" sizes="(min-width: 1024px) 50vw, 100vw" className="min-h-[380px] flex-1 md:min-h-[446px]" />
            {small.length > 0 ? (
              <div className={`grid flex-1 gap-2 ${small.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {small.map((t) => (
                  <LookTile key={t.title + t.image} tile={t} kind="small" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="h-full min-h-[380px] md:min-h-[446px]" />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
