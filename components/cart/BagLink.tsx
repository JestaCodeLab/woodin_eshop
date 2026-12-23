"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { SafeImage } from "@/components/ui/SafeImage";
import Link from "@/components/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { BagIcon } from "@/components/ui/icons";
import { formatMoney, variationText } from "@/lib/format";
import { PRICE_PLACEHOLDER } from "@/lib/placeholder";
import { useCart } from "./CartProvider";

/**
 * The bag in the navbar. Clicking it opens a small panel with what is in the bag, the subtotal and a
 * "View bag" button to the full cart page; it does not navigate by itself. Closes on outside click, Esc,
 * or when a link inside it is followed.
 */
export function BagLink() {
  const { cart, status, busy, error, remove } = useCart();
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const count = cart?.itemCount ?? 0;
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const currency = cart?.currency ?? "GHS";
  const money = (n: number | null) => (n === null ? PRICE_PLACEHOLDER : formatMoney(n, currency));

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={t(count === 1 ? "Bag, {n} item" : "Bag, {n} items", { n: count })}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-1.5 px-2 text-[13px] tracking-[0.08em]"
      >
        <BagIcon />({count})
      </button>

      {open ? (
        <div role="region" aria-label={t("Your bag")} className="absolute right-0 top-full z-40 mt-1 w-[min(92vw,380px)] border border-line bg-ivory text-ink shadow-[0_12px_32px_rgba(26,18,14,0.14)]">
          {status === "loading" && !cart ? (
            <div aria-busy="true" className="flex flex-col gap-3 p-5">
              <div className="h-16 animate-pulse bg-sand" />
              <div className="h-16 animate-pulse bg-sand" />
            </div>
          ) : !cart || cart.items.length === 0 ? (
            <div className="flex flex-col items-start gap-4 p-6">
              <span className="font-display text-[22px]">{t("Your bag is empty")}</span>
              <p className="m-0 text-[14px] font-light text-body">{t(status === "error" ? "We could not load your bag right now." : "Add a piece you love and it will show up here.")}</p>
              <Button href="/shop" onClick={close} variant="outline-brown" className="w-full">{t("Continue shopping")}</Button>
            </div>
          ) : (
            <>
              <ul className="m-0 flex max-h-[min(55vh,340px)] list-none flex-col overflow-y-auto p-0">
                {cart.items.map((item) => (
                  <li key={item.key} className="flex gap-3.5 border-b border-line px-5 py-4">
                    <Link href={`/product/${item.slug}`} onClick={close} className="relative block h-[72px] w-14 shrink-0 overflow-hidden bg-sand">
                      {item.image ? <SafeImage src={item.image} alt="" fill sizes="56px" className="object-cover object-top" /> : null}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <Link href={`/product/${item.slug}`} onClick={close} className="font-display text-[17px] leading-tight text-ink no-underline">
                        {item.name}
                      </Link>
                      {item.variation.length > 0 ? (
                        <span className="text-[12px] font-light text-muted">{item.variation.map((v) => variationText(v, t)).join(" · ")}</span>
                      ) : null}
                      <span className="mt-auto text-[13px] font-light text-body">
                        {item.quantity} × {money(item.unitPrice)}
                      </span>
                    </div>
                    <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                      <span className="text-[14px]">{money(item.lineTotal)}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void remove(item.key)}
                        className="-mb-2 min-h-9 border-0 bg-transparent p-0 text-[12px] text-body underline disabled:opacity-50"
                      >
                        {t("Remove")}
                        <span className="sr-only"> {item.name}</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-4 p-5">
                {error ? <p role="alert" className="m-0 text-[13px] text-lowstock">{t(error)}</p> : null}
                <div className="flex items-baseline justify-between">
                  <span className="label-caps tracking-[0.16em]">{t("Subtotal")}</span>
                  <span className="font-display text-[22px]">{money(cart.subtotal)}</span>
                </div>
                <Button href="/cart" onClick={close} className="w-full">{t("View bag")}</Button>
                <span className="text-center text-[12px] font-light text-muted">{t("Delivery is added at checkout.")}</span>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
