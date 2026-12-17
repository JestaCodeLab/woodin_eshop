"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

/**
 * A row of product cards that scrolls sideways, with an arrow on each side. The layout is the grid it replaces: two cards across on
 * phones and tablets, four on large screens, same gaps. Arrows move a whole screenful and disappear at either end; touch scrolling,
 * swiping and the keyboard (Tab to a card, then scroll) all work because it is an ordinary scrolling row. `active` says whether the row
 * is on screen (a hidden tab has no size), so the arrows are worked out again when its tab is opened.
 */
export function ProductCarousel({ children, active = true, label }: { children: React.ReactNode[]; active?: boolean; label: string }) {
  const { t } = useI18n();
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    // A pixel of slack, since browsers round scroll positions.
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el || !active) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      resize.disconnect();
    };
  }, [active, measure, children.length]);

  function go(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  }

  const arrow =
    "absolute top-[34%] z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-line-strong bg-ivory/95 text-ink shadow-[0_6px_18px_rgba(26,18,14,0.16)] transition hover:bg-brown hover:text-ivory focus-visible:bg-brown focus-visible:text-ivory md:flex";

  return (
    <div role="group" aria-roledescription="carousel" aria-label={label} className="relative">
      <ul
        ref={track}
        tabIndex={-1}
        className="m-0 flex list-none snap-x snap-mandatory gap-x-3 overflow-x-auto scroll-smooth p-0 pb-1 [scrollbar-width:none] motion-reduce:scroll-auto md:gap-x-5 [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, i) => (
          <li key={i} className="min-w-0 shrink-0 snap-start basis-[calc((100%-0.75rem)/2)] md:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3.75rem)/4)]">
            {child}
          </li>
        ))}
      </ul>
      <button type="button" aria-label={t("Previous products")} onClick={() => go(-1)} disabled={edge.start} className={`${arrow} left-2 disabled:pointer-events-none disabled:opacity-0 lg:-left-3`}>
        <ChevronLeftIcon size={22} />
      </button>
      <button type="button" aria-label={t("Next products")} onClick={() => go(1)} disabled={edge.end} className={`${arrow} right-2 disabled:pointer-events-none disabled:opacity-0 lg:-right-3`}>
        <ChevronRightIcon size={22} />
      </button>
    </div>
  );
}
