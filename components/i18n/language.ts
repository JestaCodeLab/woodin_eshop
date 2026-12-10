import { LOCALE_COOKIE, localizeHref, type Locale } from "@/lib/i18n/config";

export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** Remembers the choice and reloads the current page in that language. */
export function switchLocale(locale: Locale) {
  rememberLocale(locale);
  const { pathname, search, hash } = window.location;
  window.location.assign(localizeHref(`${pathname}${search}${hash}`, locale));
}
