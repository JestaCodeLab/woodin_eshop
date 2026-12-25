import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { Header } from "@/components/layout/Header";
import { JsonLd } from "@/components/seo/JsonLd";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers about ordering, paying, delivery, tracking, returns and exchanges at Woodin.",
  alternates: { canonical: "/faqs" },
};

const FORMS = {
  enquiry: "https://tsgcsms.gtpfashion.com/submit-enquiry",
  feedback: "https://tsgcsms.gtpfashion.com/submit-feedback",
  complaint: "https://tsgcsms.gtpfashion.com/submit-complaint",
};

const ext = "font-medium text-brown underline underline-offset-4";

interface Faq {
  q: string;
  /** Plain text, for the search-engine markup. */
  text: string;
  a: React.ReactNode;
}

const GROUPS: { title: string; faqs: Faq[] }[] = [
  {
    title: "Ordering and payment",
    faqs: [
      {
        q: "How do I place an order?",
        text: "Add what you like to your bag, open the bag, and choose Checkout. Enter your name, phone number and delivery address, pick a delivery option and pay. You will see your order number as soon as the payment goes through.",
        a: "Add what you like to your bag, open the bag, and choose Checkout. Enter your name, phone number and delivery address, pick a delivery option and pay. You will see your order number as soon as the payment goes through.",
      },
      {
        q: "How can I pay?",
        text: "You can pay with MTN MoMo, Telecel Cash, AT Money, or a Visa or Mastercard card. Payments are made in the secure Paystack window. For Mobile Money, approve the prompt that appears on your phone.",
        a: "You can pay with MTN MoMo, Telecel Cash, AT Money, or a Visa or Mastercard card. Payments are made in the secure Paystack window. For Mobile Money, approve the prompt that appears on your phone.",
      },
      {
        q: "Do I need an account to buy?",
        text: "No. You can check out without one. An account lets you save your details, keep favourites and see your past orders. There is no password: we email you a code each time you sign in.",
        a: "No. You can check out without one. An account lets you save your details, keep favourites and see your past orders. There is no password: we email you a code each time you sign in.",
      },
      {
        q: "Why do you need my phone number?",
        text: "We text you about your order (payment received, shipped, delivered), and the delivery rider may call you to find you. Please use a Ghana mobile number that you can answer.",
        a: "We text you about your order (payment received, shipped, delivered), and the delivery rider may call you to find you. Please use a Ghana mobile number that you can answer.",
      },
    ],
  },
  {
    title: "Delivery and tracking",
    faqs: [
      {
        q: "How is my order delivered?",
        text: "We deliver across Ghana with our courier, ShaQ Express. The delivery fee depends on your region and is shown at checkout before you pay.",
        a: (
          <>
            We deliver across Ghana with our courier, ShaQ Express. The delivery fee depends on your region and is shown at checkout before you pay. Read the <Link href="/shipping" className={ext}>shipping policy</Link>.
          </>
        ),
      },
      {
        q: "How do I track my order?",
        text: "Go to Track your order and enter your order number and email. We also text you when your order is paid, shipped and delivered.",
        a: (
          <>
            Go to <Link href="/track" className={ext}>Track your order</Link> and enter your order number and email. We also text you when your order is paid, shipped and delivered.
          </>
        ),
      },
      {
        q: "Can I change my delivery address after paying?",
        text: "Contact us as soon as you can, with your order number, and we will do our best before the order ships. Once it is with the courier the address cannot be changed.",
        a: "Contact us as soon as you can, with your order number, and we will do our best before the order ships. Once it is with the courier the address cannot be changed.",
      },
    ],
  },
  {
    title: "Returns and exchanges",
    faqs: [
      {
        q: "Can I return or exchange something?",
        text: "Yes. Items can be exchanged within 30 days of purchase for an item of the same value. There is no cash refund.",
        a: (
          <>
            Yes. Items can be exchanged within 30 days of purchase for an item of the same value. There is no cash refund. Read the full <Link href="/returns" className={ext}>returns policy</Link>.
          </>
        ),
      },
      {
        q: "What if my item arrives with a defect?",
        text: "We replace a product in full when it has a serious manufacturing defect, such as discoloration, holes or cuts in the fabric, weak fabric, bleeding or an off-shade colour, and it is still in its original state. Replacements are made after checks and approval from our Quality department.",
        a: (
          <>
            We replace a product in full when it has a serious manufacturing defect, such as discoloration, holes or cuts in the fabric, weak fabric, bleeding or an off-shade colour, and it is still in its original state. Replacements are made after checks and approval from our Quality department. See the <Link href="/returns" className={ext}>returns policy</Link> for what you get in exchange.
          </>
        ),
      },
    ],
  },
  {
    title: "Products and stores",
    faqs: [
      {
        q: "How much fabric is in one piece?",
        text: "Each fabric page shows the length of the piece in yards. Fabrics are sold by the piece.",
        a: "Each fabric page shows the length of the piece in yards. Fabrics are sold by the piece.",
      },
      {
        q: "Can I see the products in a store?",
        text: "Yes. Visit one of our stores to see ready-to-wear and fabrics in person. Use the store locator for addresses, phone numbers and opening hours.",
        a: (
          <>
            Yes. Visit one of our stores to see ready-to-wear and fabrics in person. Use the <Link href="/stores" className={ext}>store locator</Link> for addresses, phone numbers and opening hours.
          </>
        ),
      },
    ],
  },
  {
    title: "Still need help?",
    faqs: [
      {
        q: "How do I contact Woodin?",
        text: "Use the WhatsApp button on any page to chat with us. You can also send a product enquiry, feedback or a complaint through our online forms.",
        a: (
          <>
            Use the WhatsApp button on any page to chat with us. You can also send a{" "}
            <a href={FORMS.enquiry} target="_blank" rel="noopener noreferrer" className={ext}>product enquiry</a>,{" "}
            <a href={FORMS.feedback} target="_blank" rel="noopener noreferrer" className={ext}>feedback</a> or a{" "}
            <a href={FORMS.complaint} target="_blank" rel="noopener noreferrer" className={ext}>complaint</a> through our online forms.
          </>
        ),
      },
    ],
  },
];

const h2 = "m-0 mb-2 font-display text-[clamp(26px,3vw,34px)] font-normal leading-tight";

export default function FaqsPage() {
  return (
    <>
      <Header />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          url: absoluteUrl("/faqs"),
          mainEntity: GROUPS.flatMap((g) => g.faqs).map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.text },
          })),
        }}
      />
      <main>
        <article className="content-wrap mx-auto flex max-w-[860px] flex-col gap-12 py-14 md:py-20">
          <header className="flex flex-col items-center gap-4 text-center">
            <Eyebrow>Help</Eyebrow>
            <h1 className="m-0 font-display text-[clamp(38px,5.5vw,60px)] font-normal leading-none">Frequently asked questions</h1>
            <p className="m-0 text-[17px] font-light leading-[1.75] text-body">Quick answers about ordering, delivery and returns.</p>
          </header>

          {GROUPS.map((g, gi) => (
            <section key={g.title} aria-labelledby={`faq-g${gi}`}>
              <h2 id={`faq-g${gi}`} className={h2}>{g.title}</h2>
              <div className="border-t border-line">
                {g.faqs.map((f) => (
                  <details key={f.q} className="group border-b border-line">
                    <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                      {f.q}
                      <span aria-hidden="true" className="text-lg font-light group-open:hidden">+</span>
                      <span aria-hidden="true" className="hidden text-lg font-light group-open:inline">−</span>
                    </summary>
                    <p className="m-0 mb-[18px] bg-white p-5 text-[16px] font-light leading-[1.7] text-body">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
