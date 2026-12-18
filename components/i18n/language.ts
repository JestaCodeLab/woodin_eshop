import { LOCALE_COOKIE, localizeHref, type Locale } from "@/lib/i18n/config";

export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/**
 * Remembers the choice and opens the current page in that language. It replaces the page in the history rather than adding to it,
 * so the Back button goes to the page before, not to this same page in the language just left.
 */
export function switchLocale(locale: Locale) {
  rememberLocale(locale);
  const { pathname, search, hash } = window.location;
  window.location.replace(localizeHref(`${pathname}${search}${hash}`, locale));
}
