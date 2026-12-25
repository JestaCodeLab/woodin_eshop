import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { DELIVERY_BUSINESS_DAYS } from "@/lib/delivery-window";

export const metadata: Metadata = {
  title: "Shipping policy",
  description: "Where Woodin delivers, how long delivery takes, what it costs and how to track your order.",
  alternates: { canonical: "/shipping" },
};

const link = "font-medium text-brown underline underline-offset-4";

const SECTIONS: LegalSection[] = [
  {
    heading: "Where we deliver",
    body: ["We deliver across Ghana with our courier, ShaQ Express."],
  },
  {
    heading: "Delivery time",
    body: [
      `Delivery takes up to ${DELIVERY_BUSINESS_DAYS} business days, counted from the day after you place your order.`,
      "Business days are Monday to Friday. We do not deliver on Saturdays or Sundays.",
      "Checkout shows your estimated delivery dates before you pay.",
    ],
  },
  {
    heading: "Delivery fees",
    body: ["The delivery fee depends on where your order is going. It is shown at checkout before you pay."],
  },
  {
    heading: "Your delivery details",
    body: [
      "Please give us:",
      { list: ["The recipient's full name", "A Ghana mobile number that can be answered, as the rider may call", "Your address or GhanaPostGPS code", "Your region and town or city", "A nearby landmark, if there is one"] },
      "If you need to change your address after paying, contact us as soon as you can with your order number. We will do our best before the order ships. Once it is with the courier, the address cannot be changed.",
    ],
  },
  {
    heading: "Tracking your order",
    body: [
      "We text you when your payment is received, when your order ships and when it is delivered.",
      {
        node: (
          <>
            You can also follow your order on the <Link href="/track" className={link}>Track your order</Link> page with your order number and email, or under Orders in your account.
          </>
        ),
      },
    ],
  },
  {
    heading: "Problems with your delivery",
    body: [
      "If your order is late or something is not right, message us with your order number using the WhatsApp button on any page.",
      {
        node: (
          <>
            For exchanges and faulty items, see our <Link href="/returns" className={link}>returns policy</Link>.
          </>
        ),
      },
    ],
  },
];

export default function ShippingPage() {
  return <LegalPage eyebrow="Help" title="Shipping policy" sections={SECTIONS} note="This policy is subject to change based on business conditions." />;
}
