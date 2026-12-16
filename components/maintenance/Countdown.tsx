"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";

const pad = (n: number) => String(n).padStart(2, "0");

/** Days, hours, minutes and seconds left until `until` (an ISO time). Starts after load so the server and browser always agree. */
export function Countdown({ until }: { until: string }) {
  const { t } = useI18n();
  const target = new Date(until).getTime();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (left === null) return <div aria-hidden="true" className="h-[112px]" />;
  if (left === 0) return <p className="m-0 text-[18px] font-medium text-[#e9c77f]">{t("We are almost there. Please check back in a moment.")}</p>;

  const s = Math.floor(left / 1000);
  const parts = [
    { label: t("Days"), value: String(Math.floor(s / 86400)) },
    { label: t("Hours"), value: pad(Math.floor((s % 86400) / 3600)) },
    { label: t("Minutes"), value: pad(Math.floor((s % 3600) / 60)) },
    { label: t("Seconds"), value: pad(s % 60) },
  ];
  return (
    <div role="timer" aria-label={t("{d} days {h} hours {m} minutes left", { d: parts[0].value, h: parts[1].value, m: parts[2].value })} className="flex items-stretch justify-center gap-2.5 sm:gap-4">
      {parts.map((p) => (
        <div key={p.label} className="flex min-w-[68px] flex-col items-center gap-1 border border-ivory/25 bg-white/[0.06] px-3 py-3.5 sm:min-w-[86px] sm:px-4">
          <span className="font-display text-[clamp(32px,7vw,48px)] leading-none tabular-nums">{p.value}</span>
          <span className="label-caps text-[10px] tracking-[0.2em] text-[#e9ded0]">{p.label}</span>
        </div>
      ))}
    </div>
  );
}
