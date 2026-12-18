import "server-only";

/**
 * Brevo (brevo.com) contacts: newsletter sign-ups land in one list with the person's name and email.
 *
 * Env (server only, never sent to a browser):
 *   BREVO_API_KEY      an API key from Brevo > SMTP & API > API keys (starts with "xkeysib-")
 *   BREVO_LIST_ID      the number of the list to add people to (Brevo > Contacts > Lists)
 *   BREVO_DOI_TEMPLATE_ID  optional: a double opt-in template id. When set, people get Brevo's confirmation email first and are added
 *                          to the list only after they click it.
 *   BREVO_DOI_REDIRECT_URL optional: where the confirmation link sends them (defaults to the site's home page).
 */

const BASE = process.env.BREVO_API_URL?.trim() || "https://api.brevo.com/v3";

export class BrevoError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BrevoError";
  }
}

export const newsletterConfigured = () => Boolean(process.env.BREVO_API_KEY?.trim() && Number(process.env.BREVO_LIST_ID) > 0);

/** "Ama Mensah" becomes first "Ama" and last "Mensah" (Brevo's FIRSTNAME and LASTNAME attributes). */
export function splitName(name: string): { FIRSTNAME: string; LASTNAME: string } {
  const [first = "", ...rest] = name.trim().replace(/\s+/g, " ").split(" ");
  return { FIRSTNAME: first, LASTNAME: rest.join(" ") };
}

async function call(path: string, body: unknown): Promise<Response> {
  const key = process.env.BREVO_API_KEY?.trim();
  if (!key) throw new BrevoError(500, "BREVO_API_KEY is not set");
  try {
    return await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "api-key": key, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    throw new BrevoError(502, `Could not reach Brevo at ${BASE}: ${e instanceof Error ? e.message : e}`);
  }
}

/** Adds (or updates) a subscriber. Someone already on the list is not an error: their name is refreshed. */
export async function subscribe(email: string, name: string): Promise<"added" | "confirm"> {
  const listId = Number(process.env.BREVO_LIST_ID);
  if (!(listId > 0)) throw new BrevoError(500, "BREVO_LIST_ID is not set");
  const attributes = splitName(name);
  const doi = Number(process.env.BREVO_DOI_TEMPLATE_ID);

  if (doi > 0) {
    const redirectionUrl = process.env.BREVO_DOI_REDIRECT_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://woodinfashion.com";
    const res = await call("/contacts/doubleOptinConfirmation", { email, attributes, includeListIds: [listId], templateId: doi, redirectionUrl });
    if (res.ok) {
      console.log(`[newsletter] double opt-in email requested from Brevo (template ${doi}, list ${listId})`);
      return "confirm";
    }
    throw new BrevoError(res.status, `${await failureText(res)} (double opt-in, template ${doi}, list ${listId})`);
  }

  const res = await call("/contacts", { email, attributes, listIds: [listId], updateEnabled: true });
  if (res.ok) {
    console.log(`[newsletter] added to Brevo list ${listId} (${res.status === 201 ? "new contact" : "existing contact updated"})`);
    return "added"; // 201 created, 204 updated
  }
  throw new BrevoError(res.status, `${await failureText(res)} (adding to list ${listId})`);
}

async function failureText(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
  return `${body?.code ?? res.status}: ${body?.message ?? "Brevo refused the request"}`;
}
