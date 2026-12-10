"use client";

import { LOCALES } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";
import { switchLocale } from "./language";

const NAMES = { en: "English", fr: "Français" } as const;

/** "EN | FR" in the header, menu and footer. Hidden while French is switched off in WordPress. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, french, t } = useI18n();
  if (!french) return null;
  return (
    <div role="group" aria-label={t("Language")} className={`flex items-center text-xs uppercase tracking-[0.14em] ${className}`}>
      {LOCALES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 ? <span aria-hidden="true" className="opacity-40">|</span> : null}
          <button
            type="button"
            lang={l}
            aria-label={NAMES[l]}
            aria-current={l === locale ? "true" : undefined}
            onClick={() => l !== locale && switchLocale(l)}
            className={`min-h-11 border-0 bg-transparent px-1.5 uppercase tracking-[0.14em] ${l === locale ? "font-semibold underline underline-offset-[6px]" : "font-light opacity-75 hover:opacity-100"}`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
