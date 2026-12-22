import "server-only";
import { markWelcomeSent, welcomeDue } from "@/lib/customers";
import { sendSms } from "./index";
import { smsText, welcomeTemplate } from "./messages";

const inFlight = new Set<number>(); // same-instance guard against two saves racing

/**
 * One welcome text per account, the first time it has a valid Ghana mobile number (typed at checkout or in Account details).
 * "Sent" is remembered on the WooCommerce customer (meta woodin_welcome_sms_sent_at), and only accounts made in the last
 * 14 days qualify. Never throws: a text must not break saving a profile or placing an order.
 */
export async function sendWelcomeIfDue(customerId: number): Promise<void> {
  if (!welcomeTemplate()) return; // SMS_WELCOME_MESSAGE empty or off: no welcome text, and nothing is marked as sent
  if (inFlight.has(customerId)) return;
  inFlight.add(customerId);
  try {
    const due = await welcomeDue(customerId);
    if (!due) return;
    const r = await sendSms({ to: due.to, name: due.first || undefined, text: smsText({ type: "welcome", first: due.first }) });
    if (r.ok) await markWelcomeSent(customerId);
    else console.error(`[sms] welcome for customer ${customerId} not sent (${r.provider}: ${r.detail ?? "failed"})`);
  } catch (e) {
    console.error("[sms] welcome failed:", e instanceof Error ? e.message : e);
  } finally {
    inFlight.delete(customerId);
  }
}
