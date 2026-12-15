import { z } from "zod";
import { guardBrowserPost, json } from "@/lib/checkout/http";
import { removePushSubscription } from "@/lib/push-wp";

const schema = z.object({ endpoint: z.string().url().max(1000) });

/** POST /api/push/unsubscribe: forgets this browser's subscription. */
export async function POST(req: Request) {
  const blocked = guardBrowserPost(req, { scope: "push-unsubscribe", max: 20, windowMs: 10 * 60_000 });
  if (blocked) return blocked;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request" }, 400);
  await removePushSubscription(parsed.data.endpoint);
  return json({ ok: true });
}
