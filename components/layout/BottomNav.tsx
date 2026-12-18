"use client";

import { useEffect, useState } from "react";
import { useFavorites } from "@/components/account/FavoritesProvider";
import { useCart } from "@/components/cart/CartProvider";
import Link from "@/components/i18n/Link";
import { useI18n, usePath } from "@/components/i18n/I18nProvider";
import { BagIcon, HomeIcon, StoreIcon, UserIcon } from "@/components/ui/icons";

/** Pages where the bottom bar steps aside: the product page has its own add-to-bag bar, and checkout ends in a button. The bag keeps it. */
const HIDDEN = /^\/(product|checkout|maintenance)(\/|$)/;

/**
 * Phone navigation, fixed to the bottom of the screen like an app: Home, Shop, Bag (with a count) and Account. Desktop and tablet keep
 * the header menu. `Spacer` keeps the footer from sitting under the bar.
 */
export function BottomNav() {
  const { t } = useI18n();
  const path = usePath();
  const { cart } = useCart();
  const { signedIn } = useFavorites();
  const [closed, setClosed] = useState(false);

  // The maintenance page is a closed door: no shop navigation over it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setClosed(!!document.querySelector("[data-maintenance]")));
    return () => cancelAnimationFrame(frame);
  }, [path]);

  if (closed || HIDDEN.test(path)) return null;

  const count = cart?.itemCount ?? 0;
  const items = [
    { key: "home", href: "/", label: t("Home"), Icon: HomeIcon, active: path === "/" },
    { key: "shop", href: "/shop", label: t("Shop"), Icon: StoreIcon, active: path === "/shop" || path.startsWith("/insights") },
    { key: "bag", href: "/cart", label: t("Bag"), Icon: BagIcon, active: path === "/cart", badge: count },
    { key: "account", href: "/account", label: signedIn ? t("Account") : t("Sign in"), Icon: UserIcon, active: path.startsWith("/account") || path === "/login" },
  ];

  return (
    <>
      <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" />
      <nav aria-label={t("Menu")} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(26,18,14,0.08)] md:hidden">
        <ul className="m-0 grid h-16 list-none grid-cols-4 p-0">
          {items.map(({ key, href, label, Icon, active, badge }) => (
            <li key={key} className="relative">
              {active ? <span aria-hidden="true" className="absolute inset-x-6 top-0 h-[3px] bg-gold-btn" /> : null}
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={badge ? t(badge === 1 ? "Bag, {n} item" : "Bag, {n} items", { n: badge }) : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.12em] no-underline ${active ? "text-brown" : "text-ink/70"}`}
              >
                <span className="relative">
                  <Icon size={24} strokeWidth={active ? 1.8 : 1.4} />
                  {badge ? (
                    <span aria-hidden="true" className="absolute -right-2.5 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brown px-1 text-[10px] font-semibold leading-none tracking-normal text-ivory">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
