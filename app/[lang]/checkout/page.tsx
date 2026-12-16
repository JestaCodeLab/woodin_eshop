import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { Header } from "@/components/layout/Header";
import { getI18n } from "@/lib/i18n/server";
import { getCheckoutPrefill } from "@/lib/account";
import { freeDeliveryThreshold } from "@/lib/config";
import { getDeliveryOptions } from "@/lib/delivery";
import { paymentsEnabled } from "@/lib/payments-config";
import { getStores } from "@/lib/stores";
import { LogoLoader } from "@/components/ui/LogoLoader";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Checkout"), robots: { index: false } };
}

async function CheckoutContent() {
  const [deliveryOptions, prefill] = await Promise.all([getDeliveryOptions(), getCheckoutPrefill()]);
  return (
    <CheckoutFlow
      pickupStores={getStores().map(({ id, name, address }) => ({ id, name, address }))}
      payments={paymentsEnabled()}
      deliveryOptions={deliveryOptions.map(({ id, name, short, eta, fee, freeEligible }) => ({ id, name, short, eta, fee, freeEligible }))}
      freeDeliveryThreshold={freeDeliveryThreshold()}
      prefill={prefill}
      savedAddresses={prefill?.addresses.map(({ id, label, name, phone, address, area }) => ({ id, label, name, phone, address, area })) ?? []}
    />
  );
}

export default function CheckoutPage() {
  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<LogoLoader label="Loading" className="min-h-[calc(100svh-190px)]" />}>
          <CheckoutContent />
        </Suspense>
      </main>
    </>
  );
}
