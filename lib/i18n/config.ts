/**
 * Languages. English URLs have no prefix (/shop), French ones start with /fr (/fr/shop). proxy.ts rewrites the
 * English ones to app/[lang] behind the scenes. Safe for client and server code (no imports).
 */
export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
/** Remembers the visitor's choice, so the welcome window shows once. */
export const LOCALE_COOKIE = "woodin_lang";

export const toLocale = (value: string | undefined): Locale => (value === "fr" ? "fr" : DEFAULT_LOCALE);

/** For Intl date formatting. */
export const DATE_LOCALE: Record<Locale, string> = { en: "en-GB", fr: "fr-FR" };
/** For Open Graph tags. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_GH", fr: "fr_FR" };

/** "/fr/shop" -> "/shop". Paths without a language prefix come back unchanged. */
export function stripLocale(path: string): string {
  const m = /^\/(en|fr)(?=\/|\?|#|$)/.exec(path);
  if (!m) return path;
  const rest = path.slice(m[0].length);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

/** The same page in `locale`. External links, anchors, tel: and API paths are left alone. */
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/api/")) return href;
  const path = stripLocale(href);
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path.startsWith("/?") || path.startsWith("/#") ? path.slice(1) : path}`;
}

/** Canonical + hreflang links for a page, given its unprefixed path. */
export function alternatesFor(path: string, locale: Locale) {
  return {
    canonical: localizeHref(path, locale),
    languages: { en: localizeHref(path, "en"), fr: localizeHref(path, "fr"), "x-default": localizeHref(path, "en") },
  };
}
