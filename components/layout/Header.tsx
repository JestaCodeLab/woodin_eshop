import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { BagLink } from "@/components/cart/BagLink";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { accountsEnabled } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { freeDeliveryLabel } from "@/lib/config";
import { getHiddenMenu } from "@/lib/shop-menu";
import { LOGO } from "@/lib/images";
import { MenuIcon } from "@/components/ui/icons";
import { HeaderSearch } from "./HeaderSearch";
import { UserMenu } from "./UserMenu";
import { SignInLink } from "./UserMenuDropdown";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { NavList } from "./NavList";

interface HeaderProps {
  /** `overlay` sits on top of a hero image (white text, transparent). `solid` is the ivory default. */
  variant?: "solid" | "overlay";
}

const iconBtn = "flex h-11 w-11 items-center justify-center";

export async function Header({ variant = "solid" }: HeaderProps) {
  const overlay = variant === "overlay";
  const accounts = accountsEnabled();
  const { t } = await getI18n();
  const hidden = await getHiddenMenu();
  const announcement = t("Free Accra delivery over {amount} · Pay with Mobile Money", { amount: freeDeliveryLabel() });

  return (
    <header className={overlay ? "w-full text-white" : "w-full bg-ivory text-ink"}>
      <div className="hidden border-b-2 border-gold-btn bg-brown px-6 py-[11px] text-center text-xs uppercase tracking-[0.16em] text-ivory md:block">
        {announcement}
      </div>

      <div className={`border-b ${overlay ? "border-white/30" : "border-line"}`}>
        <div className="content-wrap grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2 md:gap-4 md:pb-1 md:pt-4">
          <div className="flex items-center">
            {/* Phones: hamburger + drawer. md and up: the "Track your order" link and the nav row below. */}
            <Suspense
              fallback={
                <span aria-hidden="true" className={`${iconBtn} md:hidden`}>
                  <MenuIcon size={24} />
                </span>
              }
            >
              <MobileMenu note={announcement} accounts={accounts} hidden={hidden} />
            </Suspense>
            {/* Far left on desktop, beside "Track your order". Phones have it in the menu drawer. */}
            <LanguageSwitcher className="mr-3 max-md:hidden" />
            <Link href="/track" className="hidden items-center px-2 py-3 text-xs uppercase tracking-[0.14em] md:flex">
              {t("Track your order")}
            </Link>
          </div>

          <Link href="/" aria-label={t("Woodin, Le créateur: shop home")} className="block leading-none">
            {/* "woodin®" wordmark only (white over the home page hero, brown elsewhere). */}
            <Image
              src={overlay ? LOGO.wordmarkWhite.src : LOGO.wordmarkBrown.src}
              width={LOGO.wordmarkBrown.width}
              height={LOGO.wordmarkBrown.height}
              alt="Woodin Le créateur"
              priority
              unoptimized
              className="h-7 w-auto md:h-9"
            />
          </Link>

          <div className="flex items-center justify-end gap-0.5">
            {/* Phones: the language menu here (the bag is the Bag tab at the bottom); search and account live in the menu drawer. */}
            <LanguageSwitcher className="md:hidden" align="right" />
            <HeaderSearch className={`${iconBtn} max-md:hidden`} />
            <div className="max-md:hidden">
              <BagLink />
            </div>
            {/* After the bag: the profile menu. Desktop only; phones have My account in the menu drawer. */}
            {accounts ? (
              <div className="max-md:hidden">
                <Suspense fallback={<SignInLink />}>
                  <UserMenu />
                </Suspense>
              </div>
            ) : null}
          </div>
        </div>

        <nav aria-label={t("Main")} className="content-wrap hidden md:block">
          <Suspense fallback={<NavList active={null} overlay={overlay} hidden={hidden} />}>
            <NavLinks overlay={overlay} hidden={hidden} />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
