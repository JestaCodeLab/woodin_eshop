import "server-only";
import { requestPhoneCode, verifyPhoneCode } from "./auth-wp";
import { customerNames, getCustomer, phoneState, setPhone } from "./customers";
import { sendSms, toE164 } from "./sms";
import { smsText } from "./sms/messages";

/**
 * Changing the phone number on an account needs a texted 6-digit code sent to the NEW number. WordPress makes,
 * stores and checks the code and enforces the send limits (each text costs SMS credit); this file sends the text
 * and, once the code is right, saves the number.
 */

export type PhoneResult = { ok: true } | { ok: false; status: number; message: string };

const LOAD_FAIL: PhoneResult = { ok: false, status: 502, message: "We could not load your account right now. Please try again." };
const BAD_NUMBER: PhoneResult = { ok: false, status: 400, message: "Enter a valid Ghana mobile number, like 024 000 0000." };

export async function startPhoneChange(customerId: number, phone: string, ip: string): Promise<PhoneResult> {
  const e164 = toE164(phone);
  if (!e164) return BAD_NUMBER;
  const c = await getCustomer(customerId).catch(() => null);
  if (!c) return LOAD_FAIL;
  if (phoneState(c).e164 === e164) return { ok: false, status: 400, message: "That is already the number on your account." };

  const made = await requestPhoneCode(customerId, e164, ip);
  if (!made.ok) {
    if (made.reason === "rate_limited") return { ok: false, status: 429, message: "Too many codes requested. Please wait a few minutes and try again." };
    if (made.reason === "invalid_phone") return BAD_NUMBER;
    return { ok: false, status: 502, message: "We could not send your code right now. Please try again." };
  }
  const sent = await sendSms({ to: e164, text: smsText({ type: "verify", code: made.code }), name: customerNames(c).first || undefined });
  if (!sent.ok) {
    console.error(`[phone-verify] SMS not sent: ${sent.detail ?? "unknown"}`);
    return { ok: false, status: 502, message: "We could not send the text message. Please check the number and try again." };
  }
  return { ok: true };
}

const MESSAGES = {
  wrong: "That code is not right. Check it and try again.",
  expired: "That code has expired. Ask for a new one.",
  locked: "Too many wrong tries. Ask for a new code.",
  invalid: "Enter the 6-digit code from the text message.",
} as const;

export async function confirmPhoneChange(customerId: number, phone: string, code: string): Promise<PhoneResult> {
  const e164 = toE164(phone);
  if (!e164) return BAD_NUMBER;
  const r = await verifyPhoneCode(customerId, e164, code);
  if (!r.ok) {
    if (r.reason === "unavailable") return { ok: false, status: 502, message: "We could not check your code right now. Please try again." };
    return { ok: false, status: 401, message: MESSAGES[r.reason] };
  }
  await setPhone(customerId, phone);
  return { ok: true };
}
