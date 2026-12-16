import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <>
      {/* The header reads live data (menu choices, session). Behind Suspense, a slow or failing lookup can never block this page. */}
      <Suspense fallback={<div aria-hidden="true" className="h-[120px]" />}>
        <Header />
      </Suspense>
      <main className="content-wrap flex flex-col items-center gap-4 py-24 text-center">
        <h1 className="m-0 font-display text-[clamp(36px,5vw,56px)] font-normal text-brown">{t("We could not find that page")}</h1>
        <p className="m-0 text-[19px] font-light text-body">{t("The piece may have sold out, or the link is out of date.")}</p>
        <Link href="/shop" className="label-caps mt-2 bg-brown px-8 py-4 text-ivory no-underline">
          {t("Back to the shop")}
        </Link>
      </main>
    </>
  );
}
