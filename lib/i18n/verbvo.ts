import "server-only";
import { Verbvo } from "@verbvo/sdk";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOGUE } from "./catalogue";
import { DEFAULT_LOCALE, type Locale } from "./config";
import type { Dict } from "./translate";

/**
 * Translations through Verbvo (https://verbvo.com), server side only: the secret key never reaches a browser.
 * Anything that can't be fetched (no key, Verbvo down, not approved yet) comes back as the original English, so a page never breaks.
 *
 * Env: VERBVO_KEY (a vb_sk_ key), VERBVO_API_URL (optional: http://localhost:3200 while developing).
 */

/** The last translation seen for each sentence, used only when Verbvo can't be reached. */
const lastGood = new Map<string, string>();

/**
 * A Verbvo client, or null when no key is set. A new one every time on purpose: the SDK remembers translations for as
 * long as a client lives, which would hide edits made in the dashboard. Next's cache (5 minutes) does the saving.
 */
function verbvo(onError: (e: Error) => void): Verbvo | null {
  const key = process.env.VERBVO_KEY?.trim();
  if (!key) return null;
  const baseUrl = process.env.VERBVO_API_URL?.trim() || undefined;
  try {
    return new Verbvo({ apiKey: key, baseUrl, timeoutMs: 10_000, retries: 1, onError });
  } catch (e) {
    console.error("[verbvo] VERBVO_KEY is not a valid secret key:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Translates sentences into `lang`. Nothing is cached here: use the cached helpers for pages. */
export async function translateMany(strings: string[], lang: Locale, page?: string): Promise<string[]> {
  if (lang === DEFAULT_LOCALE) return strings;
  let failed = false;
  const v = verbvo((e) => {
    failed = true;
    console.error("[verbvo]", e.message);
  });
  if (!v) return strings;
  let out: string[];
  try {
    out = await v.translateMany(strings, lang, page ? { page } : undefined);
  } catch {
    failed = true;
    out = strings;
  }
  return strings.map((source, i) => {
    const key = `${lang}\n${source}`;
    if (out[i] !== source) lastGood.set(key, out[i]);
    else if (!failed) lastGood.delete(key);
    return out[i] !== source ? out[i] : (lastGood.get(key) ?? source);
  });
}

/**
 * The whole catalogue of fixed shop text for one language, as { English: translation }. Cached for 5 minutes, so a translation
 * edited or approved in the Verbvo dashboard appears on the site within about that time. Only sentences that differ are kept, so the map stays small.
 */
export async function getUiStrings(lang: Locale): Promise<Dict> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag("verbvo", `verbvo:${lang}`);

  if (lang === DEFAULT_LOCALE || CATALOGUE.length === 0) return {};
  const out = await translateMany(CATALOGUE, lang);
  const dict: Dict = {};
  CATALOGUE.forEach((en, i) => {
    if (out[i] && out[i] !== en) dict[en] = out[i];
  });
  return dict;
}
