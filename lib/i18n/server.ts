import { lang } from "next/root-params";
import fr from "@/messages/fr.json";
import { toLocale, type Locale } from "./config";
import { getOverrides } from "./overrides";
import { translator, type Dict } from "./translate";

/** French built into the code, flattened from the per-page groups in messages/fr.json. */
const FRENCH: Dict = Object.assign({}, ...Object.values(fr as Record<string, Dict>));

export async function getLocale(): Promise<Locale> {
  return toLocale(await lang());
}

/** Translator for Server Components. Client Components use useI18n() instead. */
export async function getI18n() {
  const [locale, overrides] = await Promise.all([getLocale(), getOverrides()]);
  const dict: Dict = locale === "fr" ? { ...FRENCH, ...overrides.fr } : overrides.en;
  return { locale, dict, t: translator(dict), settings: overrides.settings, overrides };
}

/** The same strings in a given language, for the welcome window (which can preview either one). */
export function dictFor(locale: Locale, overrides: { en: Dict; fr: Dict }): Dict {
  return locale === "fr" ? { ...FRENCH, ...overrides.fr } : overrides.en;
}
