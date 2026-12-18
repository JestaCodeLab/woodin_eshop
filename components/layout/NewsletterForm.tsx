"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";

const input = "h-[54px] min-w-0 flex-1 basis-40 border border-ivory/45 bg-transparent px-[18px] text-[15px] text-ivory placeholder:text-ivory/70";

/** Footer "Join the Woodin Nation" form: name and email go to the Brevo list through /api/newsletter. */
export function NewsletterForm() {
  const { t } = useI18n();
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "confirm">("idle");
  const [first, setFirst] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus("busy");
    setError(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), website: String(form.get("website") ?? "") }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; confirm?: boolean; message?: string } | null;
      if (!res.ok || !body?.ok) {
        setStatus("idle");
        return setError(body?.message ?? "We could not sign you up right now. Please try again.");
      }
      setFirst(String(form.get("name") ?? "").trim().split(/\s+/)[0] ?? "");
      setStatus(body.confirm ? "confirm" : "done");
    } catch {
      setStatus("idle");
      setError("We could not sign you up right now. Please try again.");
    }
  }

  if (status === "done" || status === "confirm") {
    return (
      <p role="status" className="m-0 flex-1 basis-[420px] font-display text-2xl italic text-ivory">
        {status === "confirm"
          ? t("Almost there{name}. We sent you an email: click the link in it to confirm.", { name: first ? `, ${first}` : "" })
          : t("Welcome to the Woodin Nation{name}. You are on the list.", { name: first ? `, ${first}` : "" })}
      </p>
    );
  }

  return (
    <form className="flex min-w-0 flex-1 basis-[520px] flex-col gap-2" onSubmit={onSubmit} noValidate={false}>
      <div className="flex flex-wrap gap-2">
        <input id="ft-name" name="name" type="text" required maxLength={100} autoComplete="name" placeholder={t("Your name")} aria-label={t("Your name")} className={input} />
        <input id="ft-email" name="email" type="email" required autoComplete="email" placeholder={t("Email address")} aria-label={t("Email address")} className={input} />
        {/* Honeypot: hidden from people and from screen readers; only bots fill it. */}
        <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <Button type="submit" variant="ivory" disabled={status === "busy"} className="h-[54px] px-[30px] text-[13px] tracking-[0.16em] disabled:opacity-60 max-sm:w-full">
          {status === "busy" ? t("Subscribing…") : t("Subscribe")}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="m-0 text-[13px] text-[#f3c9b8]">
          {t(error)}
        </p>
      ) : null}
    </form>
  );
}
