import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Woodin gift voucher terms and conditions: where vouchers can be used, limits, loss, and expiry.",
  alternates: { canonical: "/terms" },
};

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Redemption and purchase",
    body: ["Gift vouchers are redeemable and valid only in the country of purchase, as full or part payment for products in the Woodin store."],
  },
  {
    heading: "2. Limitations",
    body: [
      "A gift voucher can be used for a single transaction only and is not redeemable for cash.",
      "If a purchase is worth more than the gift voucher, the balance must be paid with one of the payment methods available in the store.",
    ],
  },
  {
    heading: "3. Risk of loss",
    body: [
      "Gift vouchers must not be defaced, mutilated or altered, and must be kept safe from loss or theft. Woodin accepts no responsibility for vouchers that are lost, stolen, destroyed or used without your permission, and no replacement or refund will be given in those cases.",
    ],
  },
  {
    heading: "4. Expiry date",
    body: [
      "Woodin gift vouchers now have an expiry date.",
      "Please note that gift vouchers issued or sold in our stores between 2016 and 2021 are no longer valid and cannot be redeemed.",
    ],
  },
  {
    heading: "Questions",
    body: [
      {
        node: (
          <>
            For questions, comments and requests about these gift voucher terms and conditions, contact us through our website,{" "}
            <a href="https://woodinfashion.com" className="font-medium text-brown underline underline-offset-4">
              woodinfashion.com
            </a>
            , or at your nearest Woodin store.
          </>
        ),
      },
      "Woodin reserves the right to change the terms and conditions of any gift voucher at any time, and to take appropriate action, including cancelling the voucher, if it considers that necessary.",
      "These terms and conditions are the entire agreement between you, on the one hand, and Woodin and the Woodin store, on the other, in respect of the gift voucher.",
    ],
  },
];

export default function TermsPage() {
  return <LegalPage eyebrow="Terms" title="Woodin gift voucher: terms and conditions" sections={SECTIONS} />;
}
