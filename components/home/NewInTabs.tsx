"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { ProductCarousel } from "@/components/home/ProductCarousel";
import { ProductCard } from "@/components/product/ProductCard";
import { Eyebrow } from "@/components/ui/Eyebrow";
import type { ProductCardData } from "@/lib/types";

export interface NewInTab {
  id: string;
  label: string;
  products: ProductCardData[];
}

/**
 * "New in" with tabs on the far right (Ready to wear first, then Fabrics). Each tab is a sideways carousel of products.
 * Standard tab pattern: arrow keys move between tabs, only the active panel is shown.
 */
export function NewInTabs({ tabs }: { tabs: NewInTab[] }) {
  const [active, setActive] = useState(0);
  const { t } = useI18n();
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <section className="content-wrap pb-10 md:pb-16">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-x-4 gap-y-5">
        <div className="flex flex-col gap-2.5">
          <Eyebrow>{t("Just landed")}</Eyebrow>
          <h2 className="m-0 font-display text-[clamp(36px,5vw,58px)] font-normal leading-none">{t("New in")}</h2>
        </div>

        {/* Phones: one button that offers the other tab (Ready to wear shows, the button says Fabrics, and the other way round). */}
        {tabs.length > 1 ? (
          <button
            type="button"
            onClick={() => setActive((active + 1) % tabs.length)}
            aria-controls={`${uid}-panel-${tabs[(active + 1) % tabs.length].id}`}
            aria-label={t("Show {name}", { name: tabs[(active + 1) % tabs.length].label })}
            className="label-caps ml-auto h-11 border border-brown bg-transparent px-5 tracking-[0.16em] text-brown transition-colors hover:bg-brown hover:text-ivory md:hidden"
          >
            {tabs[(active + 1) % tabs.length].label}
          </button>
        ) : null}

        <div role="tablist" aria-label={t("New in categories")} className="ml-auto hidden gap-2 md:flex">
          {tabs.map((tab, i) => {
            const on = i === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${tab.id}`}
                aria-selected={on}
                aria-controls={`${uid}-panel-${tab.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`label-caps h-11 border px-5 tracking-[0.16em] transition-colors ${
                  on ? "border-brown bg-brown text-ivory" : "border-line-strong bg-transparent text-ink hover:border-brown"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {tabs.map((tab, i) => (
        <div key={tab.id} role="tabpanel" id={`${uid}-panel-${tab.id}`} aria-labelledby={`${uid}-tab-${tab.id}`} hidden={i !== active}>
          <ProductCarousel active={i === active} label={tab.label} autoplay={3500}>
            {tab.products.map((p, j) => (
              <ProductCard key={p.slug} product={p} priority={i === 0 && j < 4} />
            ))}
          </ProductCarousel>
        </div>
      ))}
    </section>
  );
}
