"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import Link from "@/components/i18n/Link";

/** Route error boundary. Client component, so it cannot render the (server) Header: it links home instead. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="content-wrap flex flex-col items-center gap-4 py-28 text-center">
      <h1 className="m-0 font-display text-[clamp(32px,5vw,44px)] font-normal text-brown">{t("The shop is taking a moment")}</h1>
      <p className="m-0 max-w-md text-[19px] font-light text-body">
        {t("We could not load this page. Please try again.")}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="label-caps bg-brown px-8 py-4 text-ivory">
          {t("Try again")}
        </button>
        <Link href="/shop" className="label-caps border border-brown px-8 py-4 text-brown no-underline">
          {t("Back to the shop")}
        </Link>
      </div>
    </main>
  );
}
