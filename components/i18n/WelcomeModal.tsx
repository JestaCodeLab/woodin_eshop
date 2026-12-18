"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { translator, type Dict } from "@/lib/i18n/translate";
import { useI18n } from "./I18nProvider";
import { rememberLocale, switchLocale } from "./language";

/** Long enough for the full-screen page loader to finish first. */
const DELAY_MS = 1200;

/**
 * First visit: choose a language. Shown until the visitor saves or closes it (remembered in a cookie).
 * The text changes with the dropdown, so it can be read before saving. Native <dialog>: focus trap and Esc.
 */
export function WelcomeModal({ dicts }: { dicts: Record<Locale, Dict> }) {
  const { locale, french } = useI18n();
  const [choice, setChoice] = useState<Locale>(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const t = translator(dicts[choice]);

  useEffect(() => {
    // Not on the maintenance page: it is a closed door, and a language question over it would suggest the shop is open.
    if (!french || document.querySelector("[data-maintenance]") || document.cookie.split("; ").some((c) => c.startsWith(`${LOCALE_COOKIE}=`))) return;
    const timer = setTimeout(() => {
      dialog.current?.showModal();
      // Otherwise the browser starts on the × button and draws a focus box around it.
      dialog.current?.focus();
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [french]);

  if (!french) return null;

  function save() {
    if (choice !== locale) return switchLocale(choice);
    rememberLocale(choice);
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      lang={choice}
      aria-labelledby="welcome-title"
      // Closing without saving (×, Esc) keeps the current language and does not ask again.
      onClose={() => {
        if (!document.cookie.includes(`${LOCALE_COOKIE}=`)) rememberLocale(locale);
      }}
      className="fixed inset-0 m-auto h-fit w-[min(94vw,720px)] max-w-none bg-white p-0 text-ink outline-none backdrop:bg-ink/70"
    >
      <div className="relative flex flex-col items-center gap-5 px-6 py-14 text-center sm:px-12 sm:py-20">
        <button type="button" aria-label={t("Close")} onClick={() => dialog.current?.close()} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center">
          <X size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <h2 id="welcome-title" className="m-0 font-display text-[clamp(32px,6vw,52px)] font-normal leading-[1.05] text-brown">
          {t("Welcome to Woodin")}
        </h2>
        <p className="m-0 max-w-[340px] text-[18px] font-light leading-relaxed">{t("Select your language.")}</p>

        <div className="mt-6 flex w-full max-w-[390px] flex-col gap-3">
          <div className="relative">
            <label htmlFor="welcome-lang" className="absolute -top-2 left-4 bg-white px-2 text-[13px] leading-none text-muted">
              {t("Language")}
            </label>
            <select
              id="welcome-lang"
              value={choice}
              onChange={(e) => setChoice(e.target.value === "fr" ? "fr" : "en")}
              className="h-[60px] w-full appearance-none border border-line-strong bg-transparent px-5 text-left text-[17px]"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
            <ChevronDown size={18} aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
          </div>
          <button type="button" onClick={save} className="label-caps h-[60px] border-0 bg-brown tracking-[0.18em] text-ivory transition-colors hover:bg-[#3a1307]">
            {t("Save preferences")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
