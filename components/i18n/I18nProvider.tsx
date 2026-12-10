"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { localizeHref, stripLocale, type Locale } from "@/lib/i18n/config";
import { translator, type Dict } from "@/lib/i18n/translate";

interface Value {
  locale: Locale;
  dict: Dict;
  /** False when French is switched off in WordPress: the language switch is hidden. */
  french: boolean;
}

const I18nContext = createContext<Value>({ locale: "en", dict: {}, french: false });

export function I18nProvider({ children, ...value }: Value & { children: ReactNode }) {
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const { locale, dict, french } = useContext(I18nContext);
  return useMemo(
    () => ({ locale, french, t: translator(dict), href: (path: string) => localizeHref(path, locale) }),
    [locale, dict, french],
  );
}

/** The current path without the language prefix, for "which menu item is active". */
export function usePath(): string {
  return stripLocale(usePathname());
}
