import Link from "@/components/i18n/Link";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Eyebrow } from "@/components/ui/Eyebrow";
import type { FabricsContent, FabricTile } from "./fabrics-types";

/** The headline with `highlight` in gold italics, when it appears in it. */
function Headline({ heading, highlight }: { heading: string; highlight: string }) {
  const at = highlight ? heading.indexOf(highlight) : -1;
  if (at < 0) return <>{heading}</>;
  return (
    <>
      {heading.slice(0, at)}
      <span className="italic text-gold-light">{highlight}</span>
      {heading.slice(at + highlight.length)}
    </>
  );
}

function Tile({ tile }: { tile: FabricTile }) {
  const inner = (
    <>
      <CoverImage
        src={tile.image}
        alt={tile.alt}
        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
        className="transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(26,18,14,0.6)_0%,rgba(26,18,14,0)_50%)]" />
      {tile.eyebrow ? <span className="relative text-xs font-medium uppercase tracking-[0.3em] text-[#e9c77f]">{tile.eyebrow}</span> : null}
      {tile.title ? <span className="relative mt-2.5 font-display text-[clamp(28px,2.6vw,34px)] leading-[1.05]">{tile.title}</span> : null}
      {tile.href ? <span className="relative mt-4 bg-gold-btn px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink">{tile.label}</span> : null}
    </>
  );
  const cls = "group relative flex h-full min-h-[480px] flex-col items-start justify-end overflow-hidden bg-espresso p-6 text-white no-underline md:min-h-[680px] md:p-8";
  return tile.href ? (
    <Link href={tile.href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/**
 * Brown band introducing fabrics. The story sits on the left; the tiles on the right fill the band from its top edge to its
 * bottom edge and run to the edge of the page. Everything is set in WordPress (Home > Fabrics).
 */
export function FabricsBand({ content, tiles }: { content: FabricsContent; tiles: FabricTile[] }) {
  return (
    <section className="bg-brown text-ivory">
      <div className={`grid ${tiles.length > 0 ? "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}`}>
        <div className="flex min-w-0 flex-col justify-center gap-5 py-10 pl-[var(--gutter)] pr-[var(--gutter)] md:py-16 md:pr-14">
          {content.eyebrow ? <Eyebrow tone="light">{content.eyebrow}</Eyebrow> : null}
          <h2 className="m-0 font-display text-[clamp(36px,5vw,56px)] font-normal leading-none">
            <Headline heading={content.heading} highlight={content.highlight} />
          </h2>
          {content.text ? <p className="m-0 text-[19px] font-light leading-[1.7] text-[#e9ded0]">{content.text}</p> : null}
          <Button href={content.button.href} variant="gold" className="self-start">
            {content.button.label}
          </Button>
        </div>

        {tiles.length > 0 ? (
          <ul className={`m-0 grid list-none gap-2 p-2 md:p-0 ${tiles.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {tiles.map((t) => (
              <li key={t.image} className="min-h-0">
                <Tile tile={t} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
