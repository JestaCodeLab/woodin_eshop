"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

/**
 * A row of product cards that scrolls sideways, with an arrow on each side. The layout is the grid it replaces: two cards across on
 * phones and tablets, four on large screens, same gaps. Arrows move a whole screenful and disappear at either end; touch scrolling,
 * swiping and the keyboard (Tab to a card, then scroll) all work because it is an ordinary scrolling row. `active` says whether the row
 * is on screen (a hidden tab has no size), so the arrows are worked out again when its tab is opened.
 *
 * `autoplay` (milliseconds) moves it along by one card on its own, and loops back to the start after the last one. It waits while the
 * pointer is over it, a finger is on it or something inside has focus, after any arrow tap or swipe it holds for a few seconds first,
 * and it never runs for people who asked their device for less motion, while the tab is in the background or while off screen.
 */
export function ProductCarousel({ children, active = true, label, autoplay = 0 }: { children: React.ReactNode[]; active?: boolean; label: string; autoplay?: number }) {
  const { t } = useI18n();
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  /** Autoplay stays quiet until this time (a person just used it), and while the pointer, a finger or focus is on it. */
  const quietUntil = useRef(0);
  const holding = useRef(false);
  const onScreen = useRef(true);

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

  useEffect(() => {
    const el = track.current;
    if (!el || !active || autoplay <= 0 || children.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A batch can hold several readings (it was out of view, then in): the last one is the current state.
    const seen = new IntersectionObserver((entries) => (onScreen.current = entries[entries.length - 1].isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    const hold = () => (holding.current = true);
    const release = () => (holding.current = false);
    // A swipe or scroll by hand counts as using it: leave it alone for a while afterwards.
    const touched = () => (quietUntil.current = Date.now() + 6000);
    const events: [string, () => void][] = [["pointerenter", hold], ["pointerleave", release], ["focusin", hold], ["focusout", release], ["touchstart", () => { hold(); touched(); }], ["touchend", () => { release(); touched(); }], ["wheel", touched]];
    events.forEach(([name, fn]) => el.parentElement?.addEventListener(name, fn, { passive: true }));
    const timer = setInterval(() => {
      if (holding.current || !onScreen.current || document.hidden || Date.now() < quietUntil.current) return;
      const first = el.children[0] as HTMLElement | undefined;
      const second = el.children[1] as HTMLElement | undefined;
      if (!first || !second) return;
      const step = second.offsetLeft - first.offsetLeft; // one card plus its gap
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + step, behavior: "smooth" });
    }, autoplay);
    return () => {
      clearInterval(timer);
      seen.disconnect();
      events.forEach(([name, fn]) => el.parentElement?.removeEventListener(name, fn));
    };
  }, [active, autoplay, children.length]);

  function go(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    quietUntil.current = Date.now() + 6000;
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
