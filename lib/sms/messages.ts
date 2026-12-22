import "server-only";
import { SITE_URL } from "@/lib/site";

/**
 * Customer SMS templates. Kept to plain GSM characters (no ₵, no curly quotes, no dashes) so each
 * stays within one 160-character SMS where possible. Amounts are written "GHS 215.00".
 */
export type SmsEvent =
  | { type: "paid"; first: string; order: string; total: string }
  | { type: "shipped"; order: string; tracking?: string }
  | { type: "ready"; order: string; store?: string }
  | { type: "delivered"; order: string; pickup: boolean }
  | { type: "refund"; order: string; amount: string }
  | { type: "cancelled"; order: string }
  | { type: "welcome"; first: string }
  | { type: "verify"; code: string };

const clean = (s: string) => s.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();

/**
 * The welcome text comes from the SMS_WELCOME_MESSAGE env var. Missing, empty, only spaces or "off" means NO welcome
 * text is sent. {name} becomes the customer's first name and {site} the shop address without https://
 * (e.g. "Akwaaba {name}! {site}/shop" -> "Akwaaba Ama! woodinfashion.com/shop").
 */
export function welcomeTemplate(): string | null {
  const t = (process.env.SMS_WELCOME_MESSAGE ?? "").trim();
  return !t || /^(off|false|0|none)$/i.test(t) ? null : t;
}

function renderWelcome(template: string, first: string): string {
  const name = clean(first);
  return template
    .replace(/\{name\}/gi, name)
    .replace(/\{site\}/gi, SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, ""))
    .replace(/\s+([!,.?])/g, "$1") // no name given: "Welcome !" -> "Welcome!"
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function smsText(e: SmsEvent): string {
  switch (e.type) {
    case "paid":
      return `Woodin: Thank you ${clean(e.first) || "for your order"}! We received your payment of GHS ${e.total} for order #${e.order}. We will text you when it ships. ${SITE_URL}/track`;
    case "shipped":
      return `Woodin: Order #${e.order} is on its way with our courier.${e.tracking ? ` Tracking no: ${clean(e.tracking)}.` : ""} Track: ${SITE_URL}/track?order=${e.order}`;
    case "ready":
      return `Woodin: Order #${e.order} is ready for collection${e.store ? ` at ${clean(e.store)}` : ""}. Please bring your order number.`;
    case "delivered":
      return `Woodin: Order #${e.order} has been ${e.pickup ? "collected" : "delivered"}. Thank you for shopping with Woodin!`;
    case "refund":
      return `Woodin: A refund of GHS ${e.amount} for order #${e.order} has been processed. Contact us if you have any questions.`;
    case "welcome":
      return renderWelcome(welcomeTemplate() ?? "", e.first);
    case "verify":
      return `Woodin: ${e.code} is your code to confirm your new phone number. It expires in 10 minutes. Never share it with anyone.`;
    case "cancelled":
      return `Woodin: Order #${e.order} has been cancelled. If you did not ask for this, please contact us.`;
  }
}
