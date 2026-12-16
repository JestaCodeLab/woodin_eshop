"use client";

import Link from "@/components/i18n/Link";
import { useI18n } from "@/components/i18n/I18nProvider";
import { isExternal, shopHref } from "@/lib/links";

export type NavKey = "men" | "women" | "fabrics" | "tshirts" | "insights" | "stores";

/** Eshop header nav. */
export const NAV_ITEMS: { key: NavKey; label: string; href: string }[] = [
  { key: "men", label: "Men", href: shopHref("men") },
  { key: "women", label: "Women", href: shopHref("women") },
  { key: "fabrics", label: "Fabrics", href: shopHref("fabrics") },
  { key: "tshirts", label: "T-Shirts", href: shopHref("tshirts") },
  { key: "insights", label: "Insights", href: "/insights" },
  { key: "stores", label: "Stores", href: "/stores" },
];

/** Presentational nav row. Reads no URL data, so it also serves as the Suspense fallback. */
export function NavList({ active, overlay, hidden = [] }: { active: NavKey | null; overlay: boolean; hidden?: NavKey[] }) {
  const { t } = useI18n();
  return (
    <ul className="m-0 flex list-none items-center justify-center gap-x-8 p-0 md:gap-x-[44px]">
      {NAV_ITEMS.filter((item) => !hidden.includes(item.key)).map((item) => {
        const isActive = item.key === active;
        const tone = overlay
          ? isActive
            ? "border-white text-white"
            : "border-transparent text-white"
          : isActive
            ? "border-gold-btn text-brown"
            : "border-transparent text-ink";
        const cls = `label-caps inline-block border-b pb-3 pt-3.5 tracking-[0.18em] no-underline ${tone}`;
        return (
          <li key={item.key}>
            {isExternal(item.href) ? (
              <a href={item.href} className={cls}>
                {t(item.label)}
              </a>
            ) : (
              <Link href={item.href} aria-current={isActive ? "page" : undefined} className={cls}>
                {t(item.label)}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
