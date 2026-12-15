import { json } from "@/lib/checkout/http";
import { getPushKey } from "@/lib/push-wp";

/** GET /api/push/key: the public key a browser needs to subscribe. 404 when notifications are not set up in WordPress. */
export async function GET() {
  const key = await getPushKey();
  return key ? json({ key }) : json({ error: "not_available" }, 404);
}
