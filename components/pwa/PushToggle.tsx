"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { currentSubscription, disablePush, enablePush, isStandalone, pushSupported } from "./push";

type State = "loading" | "unsupported" | "needs-install" | "denied" | "off" | "on";

/** Turn notifications for this device on or off (account page). */
export function PushToggle() {
  const { t } = useI18n();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      if (!pushSupported()) {
        // iPhones only allow notifications once the shop is on the home screen.
        setState(/iphone|ipad|ipod/i.test(navigator.userAgent) && !isStandalone() ? "needs-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("denied");
      setState((await currentSubscription()) && Notification.permission === "granted" ? "on" : "off");
    })();
  }, []);

  async function turnOn() {
    setBusy(true);
    setMessage(null);
    const r = await enablePush();
    setBusy(false);
    if (r === "ok") setState("on");
    else if (r === "denied") setState("denied");
    else setMessage(t("We could not turn notifications on right now. Please try again."));
  }

  async function turnOff() {
    setBusy(true);
    await disablePush();
    setBusy(false);
    setState("off");
  }

  if (state === "loading" || state === "unsupported") return null;

  return (
    <section aria-label={t("Notifications")} className="flex flex-wrap items-center justify-between gap-4 border border-line bg-white px-5 py-5 sm:px-7">
      <div className="max-w-[560px]">
        <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">{t("Notifications")}</span>
        <p className="m-0 mt-1.5 text-[15px] font-light leading-relaxed text-body">
          {state === "on"
            ? t("Notifications are on for this device: order updates and new-print alerts.")
            : state === "denied"
              ? t("Notifications are blocked in this browser. Allow them in your browser settings to turn them on.")
              : state === "needs-install"
                ? t("On iPhone, add Woodin to your home screen first (Share, then Add to Home Screen), then come back to turn notifications on.")
                : t("Get a message when your order ships and when new prints arrive.")}
        </p>
        {message ? <p role="status" className="m-0 mt-2 text-[13px] text-lowstock">{message}</p> : null}
      </div>
      {state === "off" ? (
        <button type="button" onClick={() => void turnOn()} disabled={busy} className="label-caps h-12 shrink-0 bg-brown px-6 tracking-[0.16em] text-ivory disabled:opacity-60">
          {busy ? t("Turning on…") : t("Turn on")}
        </button>
      ) : state === "on" ? (
        <button type="button" onClick={() => void turnOff()} disabled={busy} className="label-caps h-12 shrink-0 border border-ink px-6 tracking-[0.16em] text-ink disabled:opacity-60">
          {busy ? t("Turning off…") : t("Turn off")}
        </button>
      ) : null}
    </section>
  );
}
