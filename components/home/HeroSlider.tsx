"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { HeroSlide } from "./hero-types";
import { CaptionSlideView, CenteredSlideView, SplitSlideView } from "./HeroSlides";

const INTERVAL_MS = 6500;

/**
 * Home banner: crossfading campaign slides.
 * - Auto-advances every 6.5s, never paused by hover; does not auto-play when the visitor prefers
 *   reduced motion.
 * - Side arrows and touch swipe. Inactive slides are `inert` so links inside them are not tabbable.
 * Fills its (relative) parent; the overlay Header is layered on top by <Hero>.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const touchStart = useRef<number | null>(null);
  const count = slides.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduced) return;
    // Restarts after every change (manual or automatic) so a click never gets cut short.
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [reduced, index, count]);

  const go = (next: number) => setIndex((next + count) % count);

  const ctl =
    "flex h-11 w-11 items-center justify-center border-0 bg-transparent text-white transition-opacity hover:opacity-80";

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={t("Featured collections")}
      className="absolute inset-0"
      onTouchStart={(e) => {
        touchStart.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={t("{n} of {total}", { n: i + 1, total: count })}
            aria-hidden={!active}
            inert={!active}
            className={`absolute inset-0 transition-opacity duration-[900ms] ease-in-out ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {s.layout === "split" ? (
              <SplitSlideView slide={s} priority={i === 0} />
            ) : s.layout === "caption" ? (
              <CaptionSlideView slide={s} priority={i === 0} />
            ) : (
              <CenteredSlideView slide={s} priority={i === 0} />
            )}
          </div>
        );
      })}

      {/* Arrows (desktop) */}
      <button type="button" aria-label={t("Previous slide")} onClick={() => go(index - 1)} className={`${ctl} absolute left-2 top-1/2 hidden -translate-y-1/2 md:flex`}>
        <ChevronLeftIcon size={28} />
      </button>
      <button type="button" aria-label={t("Next slide")} onClick={() => go(index + 1)} className={`${ctl} absolute right-2 top-1/2 hidden -translate-y-1/2 md:flex`}>
        <ChevronRightIcon size={28} />
      </button>
    </div>
  );
}
