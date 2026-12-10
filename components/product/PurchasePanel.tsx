"use client";

import Link from "@/components/i18n/Link";
import { useState } from "react";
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
}

/** Size picker (in / low / sold-out), add to bag, wishlist heart and the "added" confirmation. */
export function PurchasePanel({ productId, title, priceLabel, inStock, sizes, threshold, sizesAreDemo }: Props) {
  const { add, busy, error } = useCart();
  const { t } = useI18n();
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [wish, setWish] = useState(false);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);

  const needsSize = sizes.length > 0;
  const picked = sizes.find((s) => s.label === size);
  const canAdd = inStock && (!needsSize || (picked !== undefined && picked.state !== "out"));

  // A size with only a few left caps the quantity; otherwise the bag limit applies.
  const maxQty = picked?.state === "low" && typeof picked.left === "number" ? Math.max(1, Math.min(9, picked.left)) : 9;
  const quantity = Math.min(qty, maxQty);

  const stockNote =
    picked?.state === "low" ? t("Only {n} left in {size}.", { n: picked.left ?? 0, size: picked.label }) : picked?.state === "out" ? t("Sold out in {size}.", { size: picked.label }) : "";
  const label = !inStock
    ? t("Sold out")
    : needsSize && !picked
      ? t("Select a size")
      : quantity > 1
        ? t("Add {n} to bag", { n: quantity })
        : t("Add to bag · {price}", { price: priceLabel });

  async function onAdd() {
    if (!canAdd) return;
    const next = await add({
      productId,
      quantity,
      variation: needsSize && size ? [{ attribute: "Size", value: size }] : [],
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
      ) : (
        <p className="m-0 text-sm font-light text-muted">{t("Sold by the piece · [LENGTH]")}</p>
      )}

      <div className="flex items-center justify-between gap-4">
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
          type="button"
          onClick={onAdd}
          disabled={!canAdd || busy}
          className="label-caps h-[60px] flex-1 border-0 bg-brown tracking-[0.2em] text-ivory transition-colors hover:bg-[#3a1307] disabled:bg-[#a99e90] disabled:text-white"
        >
          {busy ? t("Adding…") : label}
        </button>
        <button
          type="button"
          aria-label={t("Save {name} to wishlist", { name: title })}
          aria-pressed={wish}
          onClick={() => setWish((w) => !w)}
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
    </div>
  );
}
