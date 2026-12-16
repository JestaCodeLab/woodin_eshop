"use client";

import { useSearchParams } from "next/navigation";
import { usePath } from "@/components/i18n/I18nProvider";
import { NavList, type NavKey } from "./NavList";

/** Active item comes from /shop?cat=… so pages never have to pass it. */
export function NavLinks({ overlay, hidden }: { overlay: boolean; hidden: NavKey[] }) {
  const pathname = usePath();
  const cat = useSearchParams().get("cat");
  const active: NavKey | null =
    pathname === "/stores"
      ? "stores"
      : pathname === "/insights" || pathname.startsWith("/insights/")
        ? "insights"
        : pathname === "/shop" && (cat === "men" || cat === "women" || cat === "fabrics" || cat === "tshirts")
        ? cat
        : null;
  return <NavList active={active} overlay={overlay} hidden={hidden} />;
}
