"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { deliveryWindow } from "@/lib/delivery-window";
import { DATE_LOCALE } from "@/lib/i18n/config";

/** The delivery dates, shown before the customer pays. Only rendered in the browser (checkout waits for the bag). */
export function DeliveryNotice() {
  const { t, locale } = useI18n();
  const { from, to } = deliveryWindow(new Date());
  const date = new Intl.DateTimeFormat(DATE_LOCALE[locale], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div role="note" className="flex items-start gap-3.5 border-2 border-brown bg-gold-btn px-[18px] py-4 text-ink">
      <svg aria-hidden="true" className="mt-0.5 shrink-0" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" />
        <circle cx="7" cy="18" r="1.6" fill="currentColor" />
        <circle cx="17" cy="18" r="1.6" fill="currentColor" />
      </svg>
      <span className="flex flex-col gap-1">
        <span className="text-[12px] font-semibold uppercase tracking-[0.16em]">{t("Estimated delivery")}</span>
        <span className="font-display text-[22px] leading-tight">{date.format(from)} – {date.format(to)}</span>
        <span className="text-[13px] leading-snug">{t("Delivery takes up to 3 business days. We do not deliver on Saturdays or Sundays.")}</span>
      </span>
    </div>
  );
}
