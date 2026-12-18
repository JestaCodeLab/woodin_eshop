"use client";

import Link from "@/components/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { useFavorites } from "@/components/account/FavoritesProvider";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useCart } from "@/components/cart/CartProvider";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { HeartIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";
import type { SizeOption } from "@/lib/types";

interface Props {
  productId: number;
  title: string;
  priceLabel: string;
  inStock: boolean;
  /** Empty for products sold without sizes (fabrics). */
  sizes: SizeOption[];
  /** Free-delivery threshold in GH₵, null when unconfigured. */
  threshold: number | null;
  /** True while sizes/stock are demo data. */
  sizesAreDemo: boolean;
  /** Fabrics: "6 yards". Undefined hides the length. */
  yardsLabel?: string;
  /** Variable product: the options to choose from (e.g. 4 yards, 6 yards). */
  options?: { attribute: string; value: string; label: string; priceLabel: string; inStock: boolean }[];
  /** True for a variable product, even when its options could not be read. */
  variable?: boolean;
}

/** Size picker (in / low / sold-out), add to bag, wishlist heart and the "added" confirmation. */
export function PurchasePanel({ productId, title, priceLabel, inStock, sizes, threshold, sizesAreDemo, yardsLabel, options = [], variable = false }: Props) {
  const { add, busy, error } = useCart();
  const { t } = useI18n();
  const { ids, toggle } = useFavorites();
  const wish = ids.has(productId);
  const mainButton = useRef<HTMLButtonElement>(null);
  const [mainVisible, setMainVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);

  // Variable product: start on the first option that can be bought.
  const [optionValue, setOptionValue] = useState<string | null>(() => options.find((o) => o.inStock)?.value ?? null);
  const option = options.find((o) => o.value === optionValue);
  // "Length" for yards, otherwise the attribute's own name ("Size").
  const optionTitle = /^(yards?|yardage|length)$/i.test(options[0]?.attribute ?? "") ? "Length" : (options[0]?.attribute ?? "Option");
  const needsOption = variable;
  const optionOk = !needsOption || (option !== undefined && option.inStock);
  const shownPrice = option ? option.priceLabel : priceLabel;

  const needsSize = sizes.length > 0;
  const picked = sizes.find((s) => s.label === size);
  const canAdd = inStock && optionOk && (!needsSize || (picked !== undefined && picked.state !== "out"));

  // A size with only a few left caps the quantity; otherwise the bag limit applies.
  const maxQty = picked?.state === "low" && typeof picked.left === "number" ? Math.max(1, Math.min(9, picked.left)) : 9;
  const quantity = Math.min(qty, maxQty);

  const stockNote =
    picked?.state === "low" ? t("Only {n} left in {size}.", { n: picked.left ?? 0, size: picked.label }) : picked?.state === "out" ? t("Sold out in {size}.", { size: picked.label }) : "";
  const label = !inStock
    ? t("Sold out")
    : needsOption && !option
      ? t("Choose an option")
    : needsSize && !picked
      ? t("Select a size")
      : quantity > 1
        ? t("Add {n} to bag", { n: quantity })
        : t("Add to bag · {price}", { price: shownPrice });

  // Sticky bar (phones): shown while the real button is out of view, and hidden again once the footer is reached.
  useEffect(() => {
    const el = mainButton.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setMainVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    const footer = document.querySelector("footer");
    const fo = footer ? new IntersectionObserver(([e]) => setFooterVisible(e.isIntersecting)) : null;
    if (footer) fo?.observe(footer);
    return () => {
      io.disconnect();
      fo?.disconnect();
    };
  }, []);

  /** Needs a choice first (size / length)? The sticky button takes the shopper up to it instead of failing. */
  function stickyAction() {
    if (canAdd) return void onAdd();
    document.querySelector<HTMLElement>("#option-label, #size-label")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function onAdd() {
    if (!canAdd) return;
    const next = await add({
      productId,
      quantity,
      variation: option ? [{ attribute: option.attribute, value: option.value }] : needsSize && size ? [{ attribute: "Size", value: size }] : [],
    });
    if (!next) return;
    const remaining = threshold !== null && next.subtotal !== null ? threshold - next.subtotal : null;
    setAddedMsg(
      remaining === null
        ? t("Added to your bag. GH₵ [X] away from free delivery.")
        : remaining > 0
          ? t("Added to your bag. {amount} away from free delivery.", { amount: formatMoney(remaining, next.currency) })
          : t("Added to your bag. You have unlocked free delivery."),
    );
  }

  return (
    <div className="flex flex-col gap-[26px]">
      {variable ? (
        options.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            <span id="option-label" className="label-caps tracking-[0.18em]">
              {t(optionTitle)} · <span className="text-sm font-light normal-case tracking-[0.06em]">{option?.label ?? t("choose")}</span>
            </span>
            <div role="radiogroup" aria-labelledby="option-label" className={`grid gap-2.5 ${options.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
              {options.map((o) => {
                const on = optionValue === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!o.inStock}
                    onClick={() => {
                      setOptionValue(o.value);
                      setAddedMsg(null);
                    }}
                    className={`flex flex-col items-start gap-0.5 px-4 py-3 text-left ${
                      !o.inStock
                        ? "border border-dashed border-line-strong text-[#8c8279]"
                        : on
                          ? "border border-brown bg-brown text-ivory"
                          : "border border-line-strong bg-white text-ink hover:border-brown"
                    }`}
                  >
                    <span className="text-[15px] font-medium">{o.label}</span>
                    <span className="text-[13px] font-light">{o.inStock ? o.priceLabel : "Sold out"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="m-0 text-sm text-lowstock">{t("This item cannot be ordered online right now. Please check again soon.")}</p>
        )
      ) : null}

      {needsSize ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span id="size-label" className="label-caps tracking-[0.18em]">
              {t("Size")} ·{" "}
              <span className="text-sm font-light normal-case tracking-[0.06em]">{size ?? t("select")}</span>
            </span>
            <Link href="#size-guide" className="py-3 text-[13px]">
              {t("Size guide")}
            </Link>
          </div>
          <div role="group" aria-labelledby="size-label" className="grid grid-cols-5 gap-2">
            {sizes.map((s) => {
              const out = s.state === "out";
              const on = size === s.label;
              return (
                <button
                  key={s.label}
                  type="button"
                  disabled={out}
                  aria-pressed={on}
                  aria-label={out ? t("{size}, sold out", { size: s.label }) : s.state === "low" ? t("{size}, low stock", { size: s.label }) : s.label}
                  onClick={() => {
                    setSize(s.label);
                    setAddedMsg(null);
                  }}
                  className={`h-[52px] text-sm font-medium ${
                    out
                      ? "border border-dashed border-line-strong bg-transparent text-[#8c8279] line-through"
                      : on
                        ? "border border-brown bg-brown text-ivory"
                        : "border border-line-strong bg-white text-ink hover:border-brown"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <span role="status" className="min-h-[18px] text-[13px] font-medium text-lowstock">
            {stockNote}
          </span>
          {sizesAreDemo ? (
            <span className="text-[13px] font-light text-muted">{t("Model is [X] cm and wears M.")}</span>
          ) : null}
        </div>
      ) : variable ? null : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {yardsLabel ? (
            <span className="inline-flex items-center gap-2 bg-brown px-3.5 py-2 text-[15px] font-medium text-ivory">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="8" width="20" height="8" rx="1" />
                <path d="M6 8v3M10 8v4M14 8v3M18 8v4" />
              </svg>
              {yardsLabel}
            </span>
          ) : null}
          <span className="text-[15px] text-body">{t("Sold by the piece")}</span>
        </div>
      )}

      <div className="flex items-center gap-5">
        <span id="qty-label" className="label-caps tracking-[0.18em]">
          {t("Quantity")}
        </span>
        <QuantityStepper
          label={t("Quantity")}
          value={quantity}
          min={1}
          max={maxQty}
          disabled={busy || !inStock}
          onChange={(q) => {
            setQty(q);
            setAddedMsg(null);
          }}
        />
      </div>

      <div className="flex gap-2.5">
        <button
          ref={mainButton}
          type="button"
          onClick={onAdd}
          disabled={!canAdd || busy}
          className="label-caps h-[60px] flex-1 border-0 bg-brown tracking-[0.2em] text-ivory transition-colors hover:bg-[#3a1307] disabled:bg-[#a99e90] disabled:text-white"
        >
          {busy ? t("Adding…") : label}
        </button>
        <button
          type="button"
          aria-label={wish ? t("Remove {title} from favorites", { title }) : t("Save {title} to favorites", { title })}
          aria-pressed={wish}
          onClick={() => void toggle(productId)}
          className="flex h-[60px] w-[60px] items-center justify-center border border-brown bg-transparent text-brown"
        >
          <HeartIcon fill={wish ? "currentColor" : "none"} />
        </button>
      </div>

      <div role="status" aria-live="polite">
        {addedMsg ? (
          <Link
            href="/cart"
            className="flex items-center justify-between gap-3 border border-brown bg-white px-[18px] py-4 text-sm text-ink no-underline"
          >
            <span>{addedMsg}</span>
            <span className="label-caps shrink-0 tracking-[0.16em] text-brown">{t("View bag")}</span>
          </Link>
        ) : null}
        {error ? <p className="m-0 text-[13px] text-lowstock">{t(error)}</p> : null}
      </div>

      {/* Phones only: the add-to-bag button stays within reach while the shopper reads on. */}
      {!mainVisible && !footerVisible && inStock ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-ivory px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_18px_rgba(26,18,14,0.1)] lg:hidden">
          <div className="min-w-0 flex-1 leading-tight">
            <span className="block truncate font-display text-[17px]">{title}</span>
            <span className="text-[13px] text-muted">{shownPrice}{option ? ` · ${option.label}` : picked ? ` · ${picked.label}` : ""}</span>
          </div>
          {addedMsg ? (
            <Link href="/cart" className="label-caps flex h-12 shrink-0 items-center border-0 bg-brown px-6 tracking-[0.16em] text-ivory no-underline">
              {t("Added · View bag")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={stickyAction}
              disabled={busy}
              className="label-caps h-12 shrink-0 border-0 bg-brown px-6 tracking-[0.16em] text-ivory disabled:opacity-60"
            >
              {busy ? t("Adding…") : canAdd ? t("Add to bag") : needsOption ? t("Choose {option}", { option: optionTitle.toLowerCase() }) : t("Select size")}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
