"use client";

import { FR, GB } from "country-flag-icons/react/3x2";
import type { FlagComponent } from "country-flag-icons/react/3x2";
import { ChevronDown, Check } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";
import { switchLocale } from "./language";

/** What each language shows: its own name in the list, a three-letter code on the button, and a flag. */
const OPTIONS: Record<Locale, { name: string; short: string; Flag: FlagComponent }> = {
  en: { name: "English", short: "ENG", Flag: GB },
  fr: { name: "Français", short: "FRA", Flag: FR },
};

function Flag({ locale, size }: { locale: Locale; size: number }) {
  const { Flag: Svg } = OPTIONS[locale];
  return <Svg aria-hidden="true" width={size} height={(size * 2) / 3} className="shrink-0 rounded-[2px] ring-1 ring-black/15" />;
}

/**
 * Language menu: a small button (flag + "ENG") that opens a list with each language's flag and full name. Used in the header, the
 * phone menu and the footer; `placement="up"` opens it above the button for the footer, and `align="right"` lines its edge up with a button at the right of the screen. Hidden while French is switched off.
 */
export function LanguageSwitcher({ className = "", placement = "down", align = "left" }: { className?: string; placement?: "down" | "up"; align?: "left" | "right" }) {
  const { locale, french, t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => root.current && !root.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Coming back to this page with the Back button must not find the menu still open.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => e.persisted && setOpen(false);
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  if (!french) return null;
  const current = OPTIONS[locale];

  function keys(e: React.KeyboardEvent) {
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape" && open) {
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>("button")?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    }
  }

  return (
    <div ref={root} className={`relative ${className}`} onKeyDown={keys}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("Language: {name}", { name: current.name })}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 border-0 bg-transparent px-1.5 text-xs font-medium uppercase tracking-[0.14em] text-current"
      >
        <Flag locale={locale} size={22} />
        <span>{current.short}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          id={id}
          role="menu"
          translate="no"
          className={`absolute ${align === "right" ? "right-0" : "left-0"} z-50 m-0 min-w-[190px] list-none border border-line bg-ivory p-1 text-ink shadow-[0_12px_32px_rgba(0,0,0,0.2)] ${placement === "up" ? "bottom-full mb-1" : "top-full mt-1"}`}
        >
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <button
                type="button"
                role="menuitem"
                lang={l}
                aria-current={l === locale ? "true" : undefined}
                onClick={() => {
                  setOpen(false);
                  if (l !== locale) switchLocale(l);
                }}
                className={`flex w-full items-center gap-3 border-0 bg-transparent px-3 py-2.5 text-start text-[15px] normal-case tracking-normal hover:bg-sand focus:bg-sand focus:outline-none ${l === locale ? "font-semibold" : "font-light"}`}
              >
                <Flag locale={l} size={22} />
                <span className="flex-1">{OPTIONS[l].name}</span>
                {l === locale && <Check size={14} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
