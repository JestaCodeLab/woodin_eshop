import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationView } from "@/components/checkout/ConfirmationView";
import { Header } from "@/components/layout/Header";
import { getI18n } from "@/lib/i18n/server";
import { LogoLoader } from "@/components/ui/LogoLoader";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Order confirmation"), robots: { index: false } };
}

export default async function ConfirmationPage() {
  const { t } = await getI18n();
  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<LogoLoader label={t("Loading")} className="min-h-[calc(100svh-190px)]" />}>
          <ConfirmationView />
        </Suspense>
      </main>
    </>
  );
}
