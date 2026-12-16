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

let client: Verbvo | null | undefined;

/** The Verbvo client, or null when no key is set. */
export function verbvo(): Verbvo | null {
  if (client !== undefined) return client;
  const key = process.env.VERBVO_KEY?.trim();
  if (!key) return (client = null);
  const baseUrl = process.env.VERBVO_API_URL?.trim() || undefined;
  try {
    client = new Verbvo({ apiKey: key, baseUrl, timeoutMs: 10_000, retries: 1, onError: (e) => console.error("[verbvo]", e.message) });
  } catch (e) {
    console.error("[verbvo] VERBVO_KEY is not a valid secret key:", e instanceof Error ? e.message : e);
    client = null;
  }
  return client;
}

/** Translates sentences into `lang`. Not cached here beyond the SDK's own memory: use the cached helpers below for pages. */
export async function translateMany(strings: string[], lang: Locale, page?: string): Promise<string[]> {
  const v = verbvo();
  if (!v || lang === DEFAULT_LOCALE) return strings;
  try {
    return await v.translateMany(strings, lang, page ? { page } : undefined);
  } catch {
    return strings;
  }
}

/**
 * The whole catalogue of fixed shop text for one language, as { English: translation }. Cached for 5 minutes, so a translation
 * approved in the Verbvo dashboard appears on the site within about that time. Only sentences that differ are kept, so the map stays small.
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
