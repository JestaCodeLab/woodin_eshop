import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Maintenance mode. While MAINTENANCE_MODE=true every visitor sees the /maintenance page (HTTP 503, not indexed), except people
 * who opened the private preview link once: https://<site>/?preview=<MAINTENANCE_KEY>. That sets a cookie and they browse the
 * whole shop normally for MAINTENANCE_ACCESS_DAYS (default 7). Changing the key cuts everyone off at once.
 * Payment and order webhooks are never blocked (they are outside the proxy), so a payment in flight still completes.
 * No "server-only" import: the proxy uses this.
 */

export const PREVIEW_COOKIE = "woodin_preview";

export const maintenanceOn = () => process.env.MAINTENANCE_MODE === "true";

const key = () => {
  const k = process.env.MAINTENANCE_KEY?.trim();
  return k && k.length >= 12 ? k : null;
};

/** What the cookie holds: a hash of the key, never the key itself. */
const token = (k: string) => createHash("sha256").update(`woodin-preview:${k}`).digest("hex");

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** True when `given` is the preview key from the link. */
export function isPreviewKey(given: string | null | undefined): boolean {
  const k = key();
  return Boolean(k && given && same(given, k));
}

/** True when the cookie proves the visitor used the preview link. */
export function hasPreviewAccess(cookie: string | undefined): boolean {
  const k = key();
  return Boolean(k && cookie && same(cookie, token(k)));
}

export function previewCookie() {
  const k = key();
  const days = Math.min(60, Math.max(1, Number(process.env.MAINTENANCE_ACCESS_DAYS) || 7));
  return k ? { value: token(k), maxAge: days * 24 * 60 * 60 } : null;
}
