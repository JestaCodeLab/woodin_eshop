"use client";

import { useEffect } from "react";
import { LOCALE_COOKIE, localizeHref, type Locale } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";

/**
 * After the visitor picks a language, pages they open with the Back or Forward button follow it: a page the browser brings back
 * in the other language is reopened in the chosen one. Only for Back/Forward: a link someone opens on purpose keeps the language in
 * its address.
 */
export function LanguageSync() {
  const { locale } = useI18n();

  useEffect(() => {
    const sync = () => {
      const chosen = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=(en|fr)`))?.[1] as Locale | undefined;
      if (!chosen || chosen === locale) return;
      const { pathname, search, hash } = window.location;
      window.location.replace(localizeHref(`${pathname}${search}${hash}`, chosen));
    };
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "back_forward") sync();
    // A page restored from the browser's back/forward cache does not load again, so it asks here.
    const restored = (e: PageTransitionEvent) => e.persisted && sync();
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, [locale]);

  return null;
}
