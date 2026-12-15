import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { TrackOrder } from "@/components/track/TrackOrder";
import { LogoLoader } from "@/components/ui/LogoLoader";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Follow your Woodin order: enter your order number and email to see where it is.",
  robots: { index: false },
};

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
