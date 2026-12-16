import type { Metadata } from "next";
import { Suspense } from "react";
import { FeaturedLooks } from "@/components/home/FeaturedLooks";
import { Hero } from "@/components/home/Hero";
import { FabricsProductsSection, FabricsSection, MenSection, NewInSection, ShopTheLookSection } from "@/components/home/HomeSections";
import { ServicesRow } from "@/components/home/ServicesRow";
import { WearWoodin } from "@/components/home/WearWoodin";
import { SERVICES, WEAR_WOODIN_TILES } from "@/data/home";
import { alternatesFor } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";

/** Reserves space while a live section loads, so the page does not jump. */
const Reserve = ({ h }: { h: string }) => <div aria-hidden="true" className={h} />;

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: alternatesFor("/", await getLocale()) };
}

export default function HomePage() {
  return (
    <main>
      <Hero />
      <div className="pt-10 md:pt-14">
        <Suspense fallback={<Reserve h="h-[600px]" />}>
          <NewInSection />
        </Suspense>
      </div>
      <Suspense fallback={<Reserve h="h-[1100px]" />}>
        <FeaturedLooks />
      </Suspense>
      <Suspense fallback={<Reserve h="h-[960px]" />}>
        <FabricsProductsSection />
      </Suspense>
      <Suspense fallback={<Reserve h="h-[680px] bg-sand" />}>
        <ShopTheLookSection />
      </Suspense>
      <Suspense fallback={<Reserve h="h-[680px] bg-brown" />}>
        <FabricsSection />
      </Suspense>
      <div className="pt-10 md:pt-16">
        <Suspense fallback={<Reserve h="h-[960px]" />}>
          <MenSection />
        </Suspense>
      </div>
      <ServicesRow services={SERVICES} />
      <WearWoodin tiles={WEAR_WOODIN_TILES} />
    </main>
  );
}
