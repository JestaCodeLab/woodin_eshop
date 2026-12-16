import "server-only";
import { ordersBase } from "./wp-base";

/**
 * Push notifications are run by WordPress (wordpress/woodin-push.php): it keeps the subscriptions, holds the keys, sends the
 * messages and has the "Shop > Notifications" screen. The eshop only passes subscriptions along. Calls carry the shared secret.
 */

function secret(): string | null {
  const s = process.env.WC_LOGIN_SECRET?.trim();
  return s && s.length >= 20 ? s : null;
}

const route = (name: string) => `${ordersBase()}/?rest_route=/woodin/v1/${name}`;

/** The public key browsers need to subscribe. Null when the plugin is not installed. Cached for an hour. */
export async function getPushKey(): Promise<string | null> {
  try {
    const res = await fetch(route("push-key"), { next: { revalidate: 3600 }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { key?: unknown };
    return typeof data.key === "string" && /^[A-Za-z0-9_-]{80,100}$/.test(data.key) ? data.key : null;
  } catch {
    return null;
  }
}

async function post(name: string, body: unknown): Promise<boolean> {
  const key = secret();
  if (!key) return false;
  try {
    const res = await fetch(route(name), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Woodin-Secret": key },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    return res.ok;
  } catch (e) {
    console.error(`[push] ${name} failed:`, e instanceof Error ? e.message : e);
    return false;
  }
}

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const savePushSubscription = (sub: PushSubscriptionInput, customerId?: number) => post("push-subscribe", { ...sub, customer_id: customerId ?? 0 });
export const removePushSubscription = (endpoint: string) => post("push-unsubscribe", { endpoint });
