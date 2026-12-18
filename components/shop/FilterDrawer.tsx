"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import Link from "@/components/i18n/Link";
import { CloseIcon, FilterIcon } from "@/components/ui/icons";

/**
 * Phones: the shop's filters in a drawer that slides in from the right. The button is one line: a filter icon, the word "Filters" and
 * how many are on. The panel itself (links and a price form, built on the server) comes in as `children`. Pass a new `key` when the
 * filters change, so the drawer starts closed again on the new results.
 */
export function FilterDrawer({ children, count, total, clearHref }: { children: ReactNode; count: number; total: number; clearHref: string }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
    // The page behind shouldn't scroll while the drawer is up.
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex h-11 shrink-0 items-center gap-2 border border-brown bg-brown px-4 text-ivory"
      >
        <FilterIcon size={20} strokeWidth={1.6} />
        <span className="label-caps tracking-[0.16em]">{t("Filters")}</span>
        {count > 0 ? (
          <span aria-label={t("{n} applied", { n: count })} className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-btn px-1 text-[11px] font-semibold leading-none text-ink">
            {count}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="filter-drawer-title"
        onClose={() => setOpen(false)}
        // Tapping the dimmed area (the dialog element itself, outside the panel) closes it.
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[min(88vw,380px)] max-w-none animate-[woodin-filters-in_0.28s_cubic-bezier(0.2,0.7,0.2,1)] bg-ivory p-0 text-ink outline-none backdrop:bg-ink/60 motion-reduce:animate-none"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id="filter-drawer-title" className="m-0 font-display text-[26px] font-normal leading-none text-brown">
              {t("Filters")}
            </h2>
            <button type="button" aria-label={t("Close")} onClick={() => setOpen(false)} className="-mr-2 flex h-11 w-11 items-center justify-center border-0 bg-transparent">
              <CloseIcon size={22} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
          <div className="flex items-center gap-3 border-t border-line bg-ivory px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
            {count > 0 ? (
              <Link href={clearHref} className="label-caps flex h-12 flex-1 items-center justify-center border border-line-strong text-center tracking-[0.14em] text-ink no-underline">
                {t("Clear all")}
              </Link>
            ) : null}
            <button type="button" onClick={() => setOpen(false)} className="label-caps h-12 flex-[1.4] border-0 bg-brown tracking-[0.14em] text-ivory">
              {t(total === 1 ? "Show {n} piece" : "Show {n} pieces", { n: total })}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
