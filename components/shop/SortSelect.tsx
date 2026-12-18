"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n/I18nProvider";

/** Sort dropdown. Each option carries its precomputed URL so the filters stay server-built. */
export function SortSelect({
  value,
  options,
  id = "shop-sort",
  compact = false,
}: {
  value: string;
  options: { value: string; label: string; href: string }[];
  /** Two of these can be on one page (title bar on large screens, toolbar on phones): each needs its own id. */
  id?: string;
  /** Phones: no visible "Sort" word, so it fits on one line beside the filter button. */
  compact?: boolean;
}) {
  const router = useRouter();
  const { t, href } = useI18n();
  return (
    <div className="flex items-center gap-3.5">
      <label htmlFor={id} className={compact ? "sr-only" : "label-caps tracking-[0.16em]"}>
        {t("Sort")}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          const next = options.find((o) => o.value === e.target.value);
          if (next) router.push(href(next.href));
        }}
        className={`h-11 border border-line-strong bg-white px-3 text-[15px] ${compact ? "w-full min-w-0" : ""}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
