"use client";

import { useId, useState, type ReactNode } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";

/** An order card whose "Track order" button opens the tracking stages under it, without leaving the account. */
export function OrderDisclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const { t } = useI18n();
  return (
    <div className="border border-line bg-white">
      <div className="flex flex-wrap items-center gap-5 px-5 py-6 sm:px-7">
        {summary}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen((o) => !o)}
          className="label-caps flex items-center gap-2.5 border border-brown bg-transparent px-[18px] py-[13px] tracking-[0.16em] text-brown"
        >
          {t(open ? "Hide tracking" : "Track order")}
          <svg aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      <div id={panel} hidden={!open} className="border-t border-line">
        {children}
      </div>
    </div>
  );
}
