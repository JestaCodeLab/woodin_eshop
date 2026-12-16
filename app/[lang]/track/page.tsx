import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { TrackOrder } from "@/components/track/TrackOrder";
import { getI18n } from "@/lib/i18n/server";
import { LogoLoader } from "@/components/ui/LogoLoader";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Track your order"), description: t("Follow your Woodin order: enter your order number and email to see where it is."), robots: { index: false } };
}

export default function TrackPage() {
  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<LogoLoader label="Loading" className="min-h-[calc(100svh-190px)]" />}>
          <TrackOrder />
        </Suspense>
      </main>
    </>
  );
}
