import { lang } from "next/root-params";
import fr from "@/messages/fr.json";
import { toLocale, type Locale } from "./config";
import { translator, type Dict } from "./translate";
import { getUiStrings } from "./verbvo";

/** French built into the code, flattened from the per-page groups in messages/fr.json. Used until Verbvo has something better. */
const BUILT_IN_FRENCH: Dict = Object.assign({}, ...Object.values(fr as Record<string, Dict>));

export async function getLocale(): Promise<Locale> {
  return toLocale(await lang());
}

/** The French the shop shows: what Verbvo has (approved or AI, with the owner's edits), over the French built into the code. */
export async function getFrenchDict(): Promise<Dict> {
  return { ...BUILT_IN_FRENCH, ...(await getUiStrings("fr")) };
}

/** Translator for Server Components. Client Components use useI18n() instead. */
export async function getI18n() {
  const locale = await getLocale();
  const dict: Dict = locale === "fr" ? await getFrenchDict() : {};
  return { locale, dict, t: translator(dict), settings: { french: true, welcome: true } };
}
