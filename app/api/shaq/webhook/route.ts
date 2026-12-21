import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { addOrderNote, getOrder, orderMeta, updateOrder } from "@/lib/orders";
import { shaqOrderAction } from "@/lib/shaq-status";

/**
 * ShaQ Express webhook: package.status_updated moves the WooCommerce order along (Shipped when ShaQ
 * has the parcel, Completed when delivered) and adds an order note for every update. The WooCommerce
 * webhook then sends the customer's text message.
 *
 * Register this URL with ShaQ Express (their dashboard / account manager):
 *   https://woodinfashion.com/api/shaq/webhook?token=<SHAQ_WEBHOOK_TOKEN>
 * Their docs describe no payload signature, so the secret token in the URL is the check. It fails
 * closed. The order is updated BEFORE answering, so a failure answers 500 and ShaQ can send the event again (a 200 sent
 * first would lose it for good). Duplicates are expected: each event_id is remembered on the order and ignored the second time.
 */

const bodySchema = z.object({
  event: z.string(),
  event_id: z.string().min(8).max(100),
  occurred_at: z.string().optional(),
  data: z.record(z.string(), z.unknown()),
});

const packageData = z.object({
  tracking_number: z.string().min(3).max(60),
  partner_ref: z.string().regex(/^\d{1,10}$/),
  status: z.string().min(1).max(40),
  description: z.string().max(300).nullish(),
  comment: z.string().max(500).nullish(),
  meta: z.object({ proof_url: z.string().max(500).optional() }).passthrough().nullish(),
});

const SEEN_KEY = "woodin_shaq_events";

function tokenOk(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(event: z.infer<typeof bodySchema>) {
  if (event.event !== "package.status_updated") return; // other events are not used
  const parsed = packageData.safeParse(event.data);
  if (!parsed.success) return;
  const d = parsed.data;

  const order = await getOrder(Number(d.partner_ref)).catch(() => null);
  if (!order || orderMeta(order, "woodin_eshop") !== "1") return;
  // The tracking number must be the one we stored: a forged partner_ref cannot touch an order.
  if (orderMeta(order, "woodin_tracking_number")?.trim() !== d.tracking_number) return;

  let seen: string[] = [];
  try {
    const v = JSON.parse(orderMeta(order, SEEN_KEY) ?? "[]");
    if (Array.isArray(v)) seen = v.filter((x): x is string => typeof x === "string");
  } catch {}
  if (seen.includes(event.event_id)) return;

  const action = shaqOrderAction(d.status, order.status);
  const proof = d.meta?.proof_url && /^https:\/\//.test(d.meta.proof_url) ? ` Proof of delivery: ${d.meta.proof_url}` : "";
  const text = `ShaQ Express: ${d.description || d.status}${d.comment ? ` (${d.comment})` : ""}.${proof}`;

  const meta = { key: SEEN_KEY, value: JSON.stringify([...seen, event.event_id].slice(-30)), ...(order.meta_data.find((m) => m.key === SEEN_KEY)?.id ? { id: order.meta_data.find((m) => m.key === SEEN_KEY)!.id } : null) };
  await updateOrder(order.id, { ...(action.status ? { status: action.status } : null), meta_data: [meta] });
  await addOrderNote(order.id, text).catch(() => undefined);
}

export async function POST(req: Request) {
  const expected = process.env.SHAQ_WEBHOOK_TOKEN?.trim();
  if (!expected || expected.length < 16) {
    console.error("[shaq webhook] SHAQ_WEBHOOK_TOKEN is not set (16+ characters)");
    return Response.json({ message: "not_configured", data: null }, { status: 500 });
  }
  if (!tokenOk(new URL(req.url).searchParams.get("token"), expected)) {
    return Response.json({ message: "unauthorized", data: null }, { status: 401 });
  }

  const raw = await req.text();
  if (raw.length > 100_000) return Response.json({ message: "too large", data: null }, { status: 413 });
  let event: z.infer<typeof bodySchema>;
  try {
    event = bodySchema.parse(JSON.parse(raw));
  } catch {
    return Response.json({ message: "bad request", data: null }, { status: 400 });
  }

  try {
    await handle(event);
  } catch (e) {
    console.error("[shaq webhook] failed:", e instanceof Error ? e.message : e);
    return Response.json({ message: "failed", data: null }, { status: 500 });
  }
  return Response.json({ message: "", data: { status: "OK" } });
}
