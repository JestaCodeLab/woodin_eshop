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
  if (!parsed.success) return json({ error: "invalid", message: parsed.error.issues[0]?.message ?? "Check your details and try again." }, 400);
  if (!newsletterConfigured()) return json({ error: "unavailable", message: "Sign-ups are not open yet. Please try again soon." }, 503);

  try {
    const result = await subscribe(parsed.data.email, parsed.data.name);
    return json({ ok: true, confirm: result === "confirm" });
  } catch (e) {
    console.error("[newsletter]", e instanceof BrevoError ? `${e.status} ${e.message}` : e instanceof Error ? e.message : e);
    return json({ error: "unavailable", message: "We could not sign you up right now. Please try again." }, 502);
  }
}
