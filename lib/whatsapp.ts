import "server-only";

/**
 * The WhatsApp number behind the floating chat button, set with WHATSAPP_NUMBER (digits, with the country code:
 * 233503565236). A local number starting with 0 (0503565236) is read as Ghana. Unset or invalid hides the button.
 * WHATSAPP_MESSAGE (optional) is the text the chat opens with.
 */
export function whatsappNumber(): string | null {
  const digits = (process.env.WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (/^0\d{9}$/.test(digits)) return `233${digits.slice(1)}`;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

export function whatsappMessage(): string {
  return (process.env.WHATSAPP_MESSAGE ?? "").trim() || "Hello Woodin, I'd like some assistance with a purchase.";
}
