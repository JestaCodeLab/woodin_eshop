import { z } from "zod";
import { getSession } from "@/lib/auth";
import { guardBrowserPost, json } from "@/lib/checkout/http";
import { savePushSubscription } from "@/lib/push-wp";

const schema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{80,100}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{16,32}$/),
  }),
});

/**
 * POST /api/push/subscribe: remembers this browser's subscription in WordPress. A signed-in customer's subscription is
 * linked to their account (so they also get order updates); guests only get announcements.
 */
export async function POST(req: Request) {
  const blocked = guardBrowserPost(req, { scope: "push-subscribe", max: 20, windowMs: 10 * 60_000 });
  if (blocked) return blocked;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request" }, 400);

  const session = await getSession();
  const ok = await savePushSubscription({ endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth }, session?.customerId);
  return ok ? json({ ok: true }) : json({ error: "unavailable", message: "Could not turn notifications on. Please try again." }, 502);
}
