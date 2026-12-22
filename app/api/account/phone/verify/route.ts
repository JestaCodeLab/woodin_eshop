import { z } from "zod";
import { getSession } from "@/lib/auth";
import { guardBrowserPost, json } from "@/lib/checkout/http";
import { confirmPhoneChange } from "@/lib/phone-verify";

const schema = z.object({ phone: z.string().trim().min(6).max(20), code: z.string().trim().regex(/^\d{6}$/) });

/** POST /api/account/phone/verify { phone, code }: if the code is right, the account's phone number becomes `phone`. */
export async function POST(req: Request) {
  const blocked = guardBrowserPost(req, { scope: "phone-verify", max: 20, windowMs: 10 * 60_000 });
  if (blocked) return blocked;
  const session = await getSession();
  if (!session) return json({ error: "signed_out", message: "Please sign in again." }, 401);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid", message: "Enter the 6-digit code from the text message." }, 400);

  const r = await confirmPhoneChange(session.customerId, parsed.data.phone, parsed.data.code);
  return r.ok ? json({ ok: true }) : json({ error: "phone_verify_failed", message: r.message }, r.status);
}
