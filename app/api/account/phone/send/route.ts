import { z } from "zod";
import { getSession } from "@/lib/auth";
import { guardBrowserPost, json } from "@/lib/checkout/http";
import { startPhoneChange } from "@/lib/phone-verify";
import { clientIp } from "@/lib/rate-limit";

const schema = z.object({ phone: z.string().trim().min(6).max(20) });

/** POST /api/account/phone/send { phone }: texts a 6-digit code to the NEW number the signed-in customer wants to use. */
export async function POST(req: Request) {
  const blocked = guardBrowserPost(req, { scope: "phone-send", max: 6, windowMs: 10 * 60_000 });
  if (blocked) return blocked;
  const session = await getSession();
  if (!session) return json({ error: "signed_out", message: "Please sign in again." }, 401);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid", message: "Enter a valid Ghana mobile number, like 024 000 0000." }, 400);

  const r = await startPhoneChange(session.customerId, parsed.data.phone, clientIp(req));
  return r.ok ? json({ ok: true }) : json({ error: "phone_send_failed", message: r.message }, r.status);
}
