"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { BagPlusIcon, CheckIcon } from "@/components/ui/icons";
import type { SizeOption } from "@/lib/types";

interface QuickAddProps {
  productId: number;
  title: string;
  inStock: boolean;
  /** Empty for products without sizes (fabrics): they add straight away. */
  sizes: SizeOption[];
  /** Variable product (e.g. 4 or 6 yards): the icon opens the product page to choose, instead of adding straight away. */
  chooseHref?: string;
}

/**
 * Add-to-bag icon on a product card (mobile and desktop).
 * No sizes: one tap adds it. With sizes: opens a small size picker on the card, and picking a
 * size adds it. Esc or a click elsewhere closes the picker.
 */
export function QuickAdd({ productId, title, inStock, sizes, chooseHref }: QuickAddProps) {
  const { add } = useCart();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"idle" | "added" | "error">("idle");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (status === "idle") return;
    const t = setTimeout(() => setStatus("idle"), 1800);
    return () => clearTimeout(t);
  }, [status]);

  async function addToBag(size?: string) {
    setOpen(false);
    setPending(true);
    const next = await add({ productId, variation: size ? [{ attribute: "Size", value: size }] : [] });
    setPending(false);
    setStatus(next ? "added" : "error");
  }

  function onClick() {
    if (!inStock || pending) return;
    if (sizes.length > 0) setOpen((o) => !o);
    else void addToBag();
  }

  if (chooseHref && inStock) {
    return (
      <div className="pointer-events-none absolute inset-0">
        <Link
          href={chooseHref}
          aria-label={`Choose an option for ${title}`}
          className="pointer-events-auto absolute bottom-2 right-2 flex h-14 w-14 items-center justify-center transition-opacity duration-300 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        >
          <span className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-brown text-white shadow-[0_1px_8px_rgba(26,18,14,0.18)] hover:bg-[#3a1307]">
            <BagPlusIcon size={23} />
          </span>
        </Link>
      </div>
    );
  }

  // Stay visible while the picker is open, while adding, and briefly after, even without hover.
  const visible = open || pending || status !== "idle";

  return (
    <div ref={root} className="pointer-events-none absolute inset-0">
      {open ? (
        <div
          role="group"
          aria-label={`Choose a size for ${title}`}
          className="pointer-events-auto absolute inset-x-2 bottom-[72px] bg-ivory p-3 shadow-[0_2px_14px_rgba(26,18,14,0.18)]"
        >
          <span className="label-caps mb-2 block text-[11px] tracking-[0.16em]">Select a size</span>
          <div className="grid grid-cols-5 gap-1.5">
            {sizes.map((s) => {
              const out = s.state === "out";
              return (
                <button
                  key={s.label}
                  type="button"
                  disabled={out}
                  aria-label={out ? `${s.label}, sold out` : s.state === "low" ? `${s.label}, low stock` : s.label}
                  onClick={() => void addToBag(s.label)}
                  className={`h-10 text-[13px] font-medium ${
                    out
                      ? "border border-dashed border-line-strong text-[#8c8279] line-through"
                      : "border border-line-strong bg-white text-ink hover:border-brown hover:bg-brown hover:text-ivory"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onClick}
        disabled={!inStock}
        aria-busy={pending}
        aria-label={inStock ? `Add ${title} to bag` : `${title} is sold out`}
        aria-expanded={sizes.length > 0 ? open : undefined}
        className={`pointer-events-auto absolute bottom-2 right-2 flex h-14 w-14 items-center justify-center transition-opacity duration-300 disabled:opacity-50 ${
          // Pointer devices: revealed on card hover (or keyboard focus). Touch devices can't hover, so it stays visible there.
          visible
            ? "opacity-100"
            : "focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        }`}
      >
        <span
          className={`flex h-[46px] w-[46px] items-center justify-center rounded-full shadow-[0_1px_8px_rgba(26,18,14,0.18)] transition-colors ${
            pending ? "animate-pulse bg-brown text-white" : status === "added" ? "bg-instock-dot text-white" : status === "error" ? "bg-lowstock text-white" : "bg-brown text-white hover:bg-[#3a1307]"
          }`}
        >
          {status === "added" ? <CheckIcon size={22} /> : <BagPlusIcon size={23} />}
        </span>
      </button>

      <span role="status" aria-live="polite" className="sr-only">
        {pending ? `Adding ${title}` : status === "added" ? `${title} added to your bag` : status === "error" ? `Could not add ${title}` : ""}
      </span>
    </div>
  );
}
