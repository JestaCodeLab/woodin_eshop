import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Woodin collects, uses and protects your personal data, which services help us, how cookies are used, and your rights.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS: LegalSection[] = [
  {
    heading: "Who is responsible for your personal data?",
    body: [
      "Woodin is responsible for the personal data collected on this website, in line with Ghana’s Data Protection Act, 2012 (Act 843).",
      "You can reach us through the contact details on woodinfashion.com or at any Woodin store.",
    ],
  },
  {
    heading: "Which data do we collect, and what do we use it for?",
    body: [
      "We collect only what we need to serve you:",
      {
        list: [
          "Your name, email address, phone number and delivery address, so we can deliver your order and get in touch about it.",
          "Your order and payment details, so we can process the order, issue receipts and settle payment. Card and Mobile Money details are entered with our payment provider; we never see or keep your card number or Mobile Money PIN.",
          "Your account details, if you create an account: your name, email, phone number, saved addresses, favourites and past orders. You sign in with a code sent to your email, so we hold no password.",
          "Technical information such as your browser type and the pages you visit, used to keep the website secure and to understand how it is used.",
        ],
      },
      "If you turn on notifications, we store the address your browser gives us for them, so we can send you order updates and new-arrival alerts. You can turn them off at any time in your account or in your browser.",
      "We send order updates by email and text message. We only send marketing, such as our newsletter, if you have asked for it, and you can unsubscribe at any time.",
    ],
  },
  {
    heading: "Who else handles your data?",
    body: [
      "We do not sell your data. We share it only with the services that help us run the shop, and only what each one needs:",
      {
        list: [
          "Our payment provider (Paystack), which takes your payment.",
          "Our delivery partner, which receives your name, phone number and delivery address to deliver your order.",
          "Our text-message provider (FlockText), which sends order updates to your phone number.",
          "Our website host and shop system (WordPress and WooCommerce), where your orders and account are stored, and our email delivery.",
          "Cloudflare Turnstile, a check that protects sign-in from bots.",
          "A website statistics service (SiteRadar), which counts visits and page views.",
          "Google Maps on our store finder, and YouTube where an article includes a video. These may set their own cookies when you load them.",
        ],
      },
      "We may also share information if the law requires it.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      "You can ask us to show you the personal data we hold about you, to correct data that is wrong, or to delete it. You can object to the use of your data for marketing, and withdraw any consent you have given, at any time.",
      "To do any of these, contact us using the details above. We may need to confirm who you are first. Some records, such as orders and receipts, must be kept for accounting and legal reasons.",
      "You can also complain to Ghana’s Data Protection Commission if you think your data has not been handled properly.",
    ],
  },
  {
    heading: "Cookies and similar technologies",
    body: [
      "Cookies are small files stored in your browser. We use the few we need to make the shop work:",
      {
        list: [
          "Sign-in cookies, which keep you signed in. They are removed when you sign out, or after 30 days of not using the site.",
          "A bag cookie, which remembers what is in your bag, for up to 30 days.",
          "A short-lived cookie that links your browser to an order while you complete payment.",
          "Small notes kept in your browser (not sent to us), such as how many times you have visited, so we do not show the same prompt again and again.",
        ],
      },
      "Our statistics service may use similar technology to count visits. Google Maps and YouTube, when loaded, can set cookies of their own. You can block or delete cookies in your browser settings, but parts of the shop, such as signing in and the bag, will not work without the ones listed above.",
    ],
  },
  {
    heading: "How we protect your data",
    body: [
      "We take appropriate technical and organisational steps to protect your data from unauthorised access, loss or misuse. The shop uses an encrypted connection (https), sign-in codes sent to your email in place of passwords, and limits access to orders and accounts to the people who need it.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: ["We may update this policy from time to time. The latest version is always on this page, and the date at the bottom shows when it last changed."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy policy"
      intro="How Woodin collects, uses and protects your personal data when you shop with us."
      sections={SECTIONS}
      note="Last updated: December 2026."
    />
  );
}
