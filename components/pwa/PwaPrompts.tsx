"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentSubscription, enablePush, isStandalone, pushSupported } from "./push";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DAY = 24 * 60 * 60 * 1000;
const dismissedRecently = (key: string, days: number) => {
  try {
    const t = Number(localStorage.getItem(key));
    return t > 0 && Date.now() - t < days * DAY;
  } catch {
    return false;
  }
};
const remember = (key: string) => {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {}
};

/** Pages where a bar would get in the way: the sticky add-to-bag, checkout, sign in. */
const QUIET = /^\/(product|checkout|cart|login|offline)(\/|$)/;

/**
 * Registers the service worker and offers, in a sheet that slides up from the bottom, (1) adding Woodin to the home
 * screen and (2) turning on notifications. Never on a first browse: only at a moment that shows interest.
 *   - Right after an order is paid (the customer will want to follow it): at once, even on a first visit.
 *   - On a return visit, once they have looked at a few pages (so they are browsing, not bouncing).
 * Never on product, bag, checkout or sign-in pages. "Not now" is remembered (14 days for install, 30 for alerts).
 */
export function PwaPrompts() {
  const { t } = useI18n();
  const path = usePathname();
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [canAlert, setCanAlert] = useState(false);
  const [visits, setVisits] = useState(0);
  const [pages, setPages] = useState(0);
  const [paidMoment, setPaidMoment] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Development serves changing files: a service worker there would keep showing old ones.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  // Pages looked at in this visit (counts route changes too).
  useEffect(() => {
    try {
      const n = (Number(sessionStorage.getItem("woodin_pages")) || 0) + 1;
      sessionStorage.setItem("woodin_pages", String(n));
      setPages(n);
    } catch {}
  }, [path]);

  useEffect(() => {
    const onPaid = () => setTimeout(() => setPaidMoment(true), 2500);
    window.addEventListener("woodin:order-paid", onPaid);
    return () => window.removeEventListener("woodin:order-paid", onPaid);
  }, []);

  useEffect(() => {
    let n = 0;
    try {
      n = Number(localStorage.getItem("woodin_visits")) || 0;
      if (!sessionStorage.getItem("woodin_counted")) {
        n += 1;
        localStorage.setItem("woodin_visits", String(n));
        sessionStorage.setItem("woodin_counted", "1");
      }
    } catch {}
    setVisits(n);

    const standalone = isStandalone();
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setIos(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Notifications: offer them only when the browser can, and the visitor has not decided yet.
    if (pushSupported()) {
      if (Notification.permission === "default") setCanAlert(true);
      else if (Notification.permission === "granted") {
        // Already on: refresh the link to the account (signed in since?). Quietly, at most once a session.
        void currentSubscription().then((sub) => {
          if (!sub || sessionStorage.getItem("woodin_push_synced")) return;
          sessionStorage.setItem("woodin_push_synced", "1");
          void fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.toJSON()) }).catch(() => undefined);
        });
      }
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Right after paying, anywhere. Otherwise: a return visit, a few pages in, away from the pages that have their own bar.
  // Never over the maintenance page.
  const maintenance = typeof document !== "undefined" && !!document.querySelector("[data-maintenance]");
  const eligible = !maintenance && (paidMoment || (visits >= 2 && pages >= 3 && !QUIET.test(path)));
  if (hidden || !eligible) return null;
  const standalone = isStandaloneSafe();
  const showInstall = !standalone && (installEvent !== null || ios) && !dismissedRecently("woodin_install_no", 14);
  const showAlerts = !showInstall && canAlert && !dismissedRecently("woodin_alerts_no", 30);
  if (!showInstall && !showAlerts) return null;

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice.catch(() => null);
    if (choice?.outcome !== "accepted") remember("woodin_install_no");
    setInstallEvent(null);
  }

  async function turnOn() {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    if (r === "ok") {
      setNote(t("Done. We will tell you about new prints and your orders."));
      setCanAlert(false);
      setTimeout(() => setHidden(true), 3500);
    } else if (r === "denied") {
      remember("woodin_alerts_no");
      setHidden(true);
    } else {
      setNote(t("We could not turn notifications on right now."));
    }
  }

  const dismiss = (key: string) => {
    remember(key);
    setHidden(true);
  };

  const title = showInstall ? (paidMoment ? t("Follow your order from your home screen") : t("Add Woodin to your home screen")) : t("Never miss a drop");
  const perks = showInstall
    ? [t("One tap to shop, no web address to remember"), t("Follow your orders in a tap"), t("Loads faster on slow connections")]
    : [t("Be first to see new prints"), t("Know the moment your order ships")];

  return (
    <div role="dialog" aria-modal="false" aria-label={title} className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[520px] animate-[woodin-sheet-up_0.35s_cubic-bezier(0.2,0.7,0.2,1)] border border-b-0 border-line bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 shadow-[0_-8px_30px_rgba(26,18,14,0.2)] motion-reduce:animate-none md:right-5 md:mx-0 md:left-auto">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0 rounded-[12px]" />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 font-display text-[22px] font-normal leading-tight text-brown">{title}</h2>
          {note ? (
            <p role="status" className="m-0 mt-2 text-[14px] leading-snug text-body">{note}</p>
          ) : showInstall && ios && !installEvent ? (
            <p className="m-0 mt-2 text-[14px] leading-snug text-body">
              {t("Tap Share at the bottom of Safari, then Add to Home Screen.")}
            </p>
          ) : (
            <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-[14px] leading-snug text-body">
              {perks.map((perk) => (
                <li key={perk}>✓ {perk}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {!note ? (
        <div className="mt-4 flex items-center gap-3">
          {showInstall && installEvent ? (
            <button type="button" onClick={() => void install()} className="label-caps h-12 flex-1 bg-brown px-5 tracking-[0.16em] text-ivory">{t("Add to home screen")}</button>
          ) : null}
          {showAlerts ? (
            <button type="button" onClick={() => void turnOn()} disabled={busy} className="label-caps h-12 flex-1 bg-brown px-5 tracking-[0.16em] text-ivory disabled:opacity-60">{busy ? t("Turning on…") : t("Turn on notifications")}</button>
          ) : null}
          <button type="button" onClick={() => dismiss(showInstall ? "woodin_install_no" : "woodin_alerts_no")} className="h-12 px-3 text-[14px] text-muted underline">{ios && !installEvent && showInstall ? t("Got it") : t("Not now")}</button>
        </div>
      ) : null}
    </div>
  );
}

function isStandaloneSafe() {
  return typeof window !== "undefined" && isStandalone();
}
