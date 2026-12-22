"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/account/Notice";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";

const field = "h-[52px] w-full border border-line-strong bg-white px-3.5 text-[15px] focus:border-brown";
const label = "text-xs font-medium uppercase tracking-[0.14em]";

/** Name and phone. The email is how they sign in, so it is shown but cannot be edited. */
export function ProfileForm({ initial }: { initial: { firstName: string; lastName: string; phone: string; email: string } }) {
  const router = useRouter();
  const { t } = useI18n();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  // The number saved on the account. Typing a different one asks for a text code before it is saved.
  const [saved, setSaved] = useState(initial.phone);
  const [pending, setPending] = useState<string | null>(null); // new number awaiting its code
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pending) codeInput.current?.focus();
  }, [pending]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function post(path: string, body: unknown): Promise<{ ok: boolean; message?: string; data: Record<string, unknown> | null }> {
    try {
      const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      return { ok: res.ok, message: typeof data?.message === "string" ? data.message : undefined, data };
    } catch {
      return { ok: false, message: "We could not reach the shop. Check your connection and try again.", data: null };
    }
  }

  async function sendCode(phone: string): Promise<boolean> {
    const r = await post("/api/account/phone/send", { phone });
    if (!r.ok) {
      setMsg({ tone: "error", text: r.message ?? "We could not send the code." });
      return false;
    }
    setCode("");
    setCooldown(60);
    return true;
  }

  async function confirm(ev: React.FormEvent) {
    ev.preventDefault();
    if (!pending || code.length !== 6) return;
    setBusy(true);
    setMsg(null);
    const r = await post("/api/account/phone/verify", { phone: pending, code });
    setBusy(false);
    if (!r.ok) {
      setCode("");
      codeInput.current?.focus();
      return setMsg({ tone: "error", text: r.message ?? "That code did not work." });
    }
    setSaved(pending);
    setV((s) => ({ ...s, phone: pending }));
    setPending(null);
    setMsg({ tone: "success", text: "Your new number is confirmed and saved." });
    router.refresh();
  }

  function cancelChange() {
    setPending(null);
    setCode("");
    setMsg(null);
    setV((s) => ({ ...s, phone: saved }));
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: v.firstName, lastName: v.lastName, phone: v.phone }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string; phoneHeld?: boolean } | null;
      if (!res.ok) setMsg({ tone: "error", text: data?.message ?? "We could not save that. Please try again." });
      else if (data?.phoneHeld) {
        // Name saved; the new number waits for its code.
        if (await sendCode(v.phone)) {
          setPending(v.phone);
          setMsg({ tone: "success", text: "Your name is saved. Enter the code we texted to confirm your new number." });
        }
        router.refresh();
      } else {
        setSaved(v.phone);
        setMsg({ tone: "success", text: "Your details are saved." });
        router.refresh();
      }
    } catch {
      setMsg({ tone: "error", text: "We could not reach the shop. Check your connection and try again." });
    }
    setBusy(false);
  }

  const on = (k: "firstName" | "lastName" | "phone") => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="flex max-w-[720px] flex-col gap-6">
      <div className="grid gap-[18px] sm:grid-cols-2">
        <div className="flex flex-col gap-1.5"><label htmlFor="ad-first" className={label}>{t("First name")}</label><input id="ad-first" required autoComplete="given-name" value={v.firstName} onChange={on("firstName")} className={field} /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="ad-last" className={label}>{t("Last name")}</label><input id="ad-last" autoComplete="family-name" value={v.lastName} onChange={on("lastName")} className={field} /></div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ad-email" className={label}>{t("Email")}</label>
          <input id="ad-email" type="email" value={v.email} disabled aria-describedby="ad-email-note" className={`${field.replace("bg-white", "bg-sand")} cursor-not-allowed text-muted`} />
          <span id="ad-email-note" className="text-[13px] font-light text-muted">{t("This is how you sign in, so it cannot be changed here.")}</span>
        </div>
        <div className="flex flex-col gap-1.5"><label htmlFor="ad-phone" className={label}>{t("Phone (for MoMo & delivery)")}</label><input id="ad-phone" type="tel" autoComplete="tel" placeholder="024 000 0000" value={v.phone} onChange={on("phone")} disabled={pending !== null} aria-describedby="ad-phone-note" className={field} /><span id="ad-phone-note" className="text-[13px] font-light text-muted">{t(saved ? "If you change your number we will text a code to the new one to confirm it." : "We use this for MoMo payments and to text you delivery updates.")}</span></div>
      </div>
      {pending ? (
        <div className="flex flex-col gap-3 border border-line bg-sand px-5 py-5">
          <label htmlFor="phone-code" className="text-[15px] font-light text-body">
            {t("We texted a 6-digit code to")} <span className="font-medium text-ink">{pending}</span>. {t("It expires in 10 minutes.")}
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="phone-code"
              ref={codeInput}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              className="h-[52px] w-[170px] border border-line-strong bg-white px-4 text-center font-display text-[24px] tracking-[0.35em] text-brown focus:border-brown"
            />
            <Button type="button" size="lg" disabled={busy || code.length !== 6} onClick={(e) => void confirm(e)}>{t(busy ? "Checking…" : "Confirm number")}</Button>
            <button
              type="button"
              disabled={busy || cooldown > 0}
              onClick={() => void sendCode(pending)}
              className="border-0 bg-transparent p-0 text-[13px] text-body underline disabled:text-muted disabled:no-underline"
            >
              {cooldown > 0 ? t("Send a new code in {n}s", { n: cooldown }) : t("Send a new code")}
            </button>
            <button type="button" onClick={cancelChange} className="border-0 bg-transparent p-0 text-[13px] text-body underline">{t("Keep my old number")}</button>
          </div>
          <p className="m-0 text-[13px] font-light text-muted">{t("Never share this code. Woodin will never ask you for it.")}</p>
        </div>
      ) : null}
      <div className="flex flex-col items-start gap-4">
        {pending ? null : <Button type="submit" size="lg" disabled={busy}>{t(busy ? "Saving…" : "Save changes")}</Button>}
        {msg ? <Notice tone={msg.tone}>{t(msg.text)}</Notice> : null}
      </div>
    </form>
  );
}
