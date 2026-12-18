import { z } from "zod";
import { BrevoError, newsletterConfigured, subscribe } from "@/lib/brevo";
import { guardBrowserPost, json } from "@/lib/checkout/http";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "That name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  /** A field real visitors never see: bots that fill every box fill this too. */
  website: z.string().max(0).optional(),
});

/**
 * POST /api/newsletter: adds a name and email to the Brevo list.
 * Same-origin and rate limited. A bot (the hidden field filled in) gets the same "thanks" as a person, so it learns nothing.
 */
export async function POST(req: Request) {
  const blocked = guardBrowserPost(req, { scope: "newsletter", max: 5, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const raw = await req.json().catch(() => null);
  if (raw && typeof raw === "object" && typeof (raw as { website?: unknown }).website === "string" && (raw as { website: string }).website.length > 0) return json({ ok: true });

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    console.warn("[newsletter] rejected: " + (parsed.error.issues[0]?.message ?? "invalid"));
  }
  if (!parsed.success) return json({ error: "invalid", message: parsed.error.issues[0]?.message ?? "Check your details and try again." }, 400);
  if (!newsletterConfigured()) {
    console.error(`[newsletter] not configured: BREVO_API_KEY is ${process.env.BREVO_API_KEY?.trim() ? "set" : "MISSING"}, BREVO_LIST_ID is ${Number(process.env.BREVO_LIST_ID) > 0 ? "set" : "MISSING or not a number"}`);
    return json({ error: "unavailable", message: "Sign-ups are not open yet. Please try again soon." }, 503);
  }

  try {
    const result = await subscribe(parsed.data.email, parsed.data.name);
    return json({ ok: true, confirm: result === "confirm" });
  } catch (e) {
    // The key's shape (never its value): a Brevo key starts with "xkeysib-"; anything else is the wrong kind of key.
    const key = process.env.BREVO_API_KEY?.trim() ?? "";
    console.error("[newsletter] sign-up failed:", e instanceof BrevoError ? `Brevo answered ${e.status} ${e.message}` : e instanceof Error ? e.message : e, `| key looks like a Brevo key: ${key.startsWith("xkeysib-")} (length ${key.length})`);
    return json({ error: "unavailable", message: "We could not sign you up right now. Please try again." }, 502);
  }
}
