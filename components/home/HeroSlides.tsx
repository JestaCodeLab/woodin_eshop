import { ArrowRight } from "lucide-react";
import Link from "@/components/i18n/Link";
import { CoverImage } from "@/components/ui/CoverImage";
import type { CaptionSlide, CenteredSlide, HeroPanel, SplitSlide } from "./hero-types";

/** The three designs a home banner slide can have. Each fills its (relative) parent. */

const linkBase = "no-underline uppercase";

/** Centered title near the bottom, then a row of links: the first is a yellow button. */
export function CenteredSlideView({ slide, priority }: { slide: CenteredSlide; priority: boolean }) {
  return (
    <>
      <CoverImage src={slide.image} alt={slide.alt} pos={slide.pos} sizes="100vw" priority={priority} />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(26,18,14,0.5)_0%,rgba(26,18,14,0)_24%,rgba(26,18,14,0)_44%,rgba(26,18,14,0.7)_100%)]"
      />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-[22px] px-4 pb-16 text-center text-white md:pb-24">
        <h2 className="m-0 font-display text-[clamp(30px,8vw,104px)] font-normal uppercase leading-none tracking-[0.14em]">{slide.title}</h2>
        {slide.eyebrow ? <span className="text-xs uppercase tracking-[0.34em] md:text-lg md:tracking-[0.42em]">{slide.eyebrow}</span> : null}
        {slide.links.length > 0 ? (
          <nav aria-label={`Shop ${slide.title}`} className="mt-2 flex flex-wrap justify-center gap-x-8 gap-y-3 md:mt-[18px] md:gap-x-[52px]">
            {slide.links.map((l, li) => (
              <Link
                key={l.href + l.label}
                href={l.href}
                className={`${linkBase} text-sm tracking-[0.12em] md:text-[15px] ${
                  li === 0 ? "bg-gold-btn px-7 py-3.5 font-semibold text-ink hover:brightness-105 hover:saturate-150" : "border-b border-white pb-1.5 pt-2.5 text-white"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>
    </>
  );
}

/** Full photo, caption (small line, big headline, description) bottom-left, one button bottom-right. */
export function CaptionSlideView({ slide, priority }: { slide: CaptionSlide; priority: boolean }) {
  return (
    <>
      <CoverImage src={slide.image} alt={slide.alt} pos={slide.pos} sizes="100vw" priority={priority} />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(26,18,14,0.5)_0%,rgba(26,18,14,0)_60%),linear-gradient(0deg,rgba(26,18,14,0.6)_0%,rgba(26,18,14,0)_50%),linear-gradient(180deg,rgba(26,18,14,0.35)_0%,rgba(26,18,14,0)_20%)]"
      />
      <div className="content-wrap absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 pb-14 text-white md:pb-20">
        <div className="flex max-w-[min(100%,760px)] flex-col gap-4 md:gap-5">
          {slide.eyebrow ? <span className="text-xs uppercase tracking-[0.3em] md:text-sm">{slide.eyebrow}</span> : null}
          <h2 className="m-0 font-display text-[clamp(40px,7.2vw,116px)] font-normal uppercase leading-[0.92]">{slide.title}</h2>
          {slide.text ? <p className="m-0 max-w-[34rem] text-base font-light leading-relaxed md:text-xl">{slide.text}</p> : null}
        </div>
        {slide.cta ? (
          <Link
            href={slide.cta.href}
            className={`${linkBase} inline-flex items-center gap-3 bg-gold-btn px-7 py-4 text-sm font-medium tracking-[0.06em] text-ink hover:brightness-105 hover:saturate-150 md:px-9 md:py-5 md:text-base`}
          >
            {slide.cta.label}
            <ArrowRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </>
  );
}

function PanelView({ panel, priority }: { panel: HeroPanel; priority: boolean }) {
  return (
    <div className="relative min-h-0 overflow-hidden">
      <CoverImage src={panel.image} alt={panel.alt} pos={panel.pos} sizes="(min-width: 768px) 50vw, 100vw" priority={priority} />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(26,18,14,0.72)_0%,rgba(26,18,14,0.35)_38%,rgba(26,18,14,0)_62%)]" />
      {/* Only the small line, the caption and the button, at the bottom of the panel. */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-7 text-center text-white [text-shadow:0_1px_14px_rgba(26,18,14,0.45)] md:pb-14">
        {panel.sub ? <span className="text-[11px] uppercase tracking-[0.34em] md:text-sm">{panel.sub}</span> : null}
        {panel.caption ? <span className="mt-2 font-display text-[clamp(18px,2.6vw,38px)] leading-tight md:mt-3">{panel.caption}</span> : null}
        {panel.link ? (
          <Link
            href={panel.link.href}
            className={`${linkBase} mt-4 bg-gold-btn px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ink [text-shadow:none] hover:brightness-105 hover:saturate-150 md:mt-6 md:px-9 md:py-4 md:text-[13px]`}
          >
            {panel.link.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Two panels side by side; on phones they stack, half the height each. */
export function SplitSlideView({ slide, priority }: { slide: SplitSlide; priority: boolean }) {
  return (
    <div className="absolute inset-0 grid grid-rows-2 gap-0 md:grid-cols-2 md:grid-rows-1">
      <PanelView panel={slide.panels[0]} priority={priority} />
      <PanelView panel={slide.panels[1]} priority={priority} />
    </div>
  );
}
