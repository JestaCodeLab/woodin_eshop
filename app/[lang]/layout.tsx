import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Jost } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Suspense } from "react";
import { PwaPrompts } from "@/components/pwa/PwaPrompts";
import { FavoritesProvider } from "@/components/account/FavoritesProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { LanguageSync } from "@/components/i18n/LanguageSync";
import { WelcomeModal } from "@/components/i18n/WelcomeModal";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { PageLoader } from "@/components/layout/PageLoader";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { accountsEnabled } from "@/lib/auth";
import { LOCALES, OG_LOCALE } from "@/lib/i18n/config";
import { getI18n, getFrenchDict } from "@/lib/i18n/server";
import { turnstileSiteKey } from "@/lib/turnstile";
import { SOCIAL_LINKS } from "@/lib/social";
import { whatsappMessage, whatsappNumber } from "@/lib/whatsapp";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, OG_IMAGES, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";
import "../globals.css";

// Display face: DM Serif Display (single weight, regular + italic). Swap for the licensed
// Le Jeune Deck with next/font/local and keep the --font-dm-serif variable name
// (or update --font-display in globals.css).
const displayFont = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t(DEFAULT_TITLE), template: "%s · Woodin" },
    description: t(DEFAULT_DESCRIPTION),
    applicationName: "Woodin Shop",
    // Pages set their own canonical URL. Title/description for link previews flow in from each page.
    appleWebApp: { capable: true, title: "Woodin", statusBarStyle: "default" },
    // The link preview picture. Pages that set their own openGraph also pass OG_IMAGES (lib/site.ts), since that replaces this whole object.
    openGraph: { type: "website", siteName: SITE_NAME, locale: OG_LOCALE[locale], images: OG_IMAGES },
    twitter: { card: "summary_large_image", images: OG_IMAGES.map((i) => i.url) },
    formatDetection: { telephone: false },
    verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#521B0A",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!(LOCALES as readonly string[]).includes(lang)) notFound();
  const { locale, dict, settings } = await getI18n();
  return (
    <html lang={locale} className={`${displayFont.variable} ${jost.variable}`}>
      <body className="flex min-h-dvh flex-col bg-ivory font-text text-ink">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                "@id": absoluteUrl("/#organization"),
                name: SITE_NAME,
                alternateName: "Woodin Le créateur",
                url: SITE_URL,
                logo: absoluteUrl("/icon-512.png"),
                sameAs: SOCIAL_LINKS.map((l) => l.href),
              },
              {
                "@type": "WebSite",
                "@id": absoluteUrl("/#website"),
                name: "Woodin Shop",
                url: SITE_URL,
                inLanguage: locale === "fr" ? "fr" : "en-GH",
                publisher: { "@id": absoluteUrl("/#organization") },
                potentialAction: {
                  "@type": "SearchAction",
                  target: { "@type": "EntryPoint", urlTemplate: absoluteUrl("/shop?q={search_term_string}") },
                  "query-input": "required name=search_term_string",
                },
              },
            ],
          }}
        />
        {/* SiteRadar analytics. Loaded after the page is interactive so it never delays rendering. */}
        <Script src="https://www.siterada.com/t.js" data-site="woodin-fashion-online-shop-c1d83f19" strategy="afterInteractive" />
        <I18nProvider locale={locale} dict={dict} french={settings.french}>
          <PageLoader />
          <LanguageSync />
          <CartProvider>
            <FavoritesProvider authEnabled={accountsEnabled()} siteKey={turnstileSiteKey()}>
              <div className="flex-1">{children}</div>
              <Footer />
              {/* Reads the address (usePathname), which is only known per request: it needs its own Suspense boundary, like PwaPrompts. */}
              <Suspense fallback={null}>
                <BottomNav />
              </Suspense>
              {whatsappNumber() ? (
                <Suspense fallback={null}>
                  <WhatsAppButton number={whatsappNumber()!} message={whatsappMessage()} />
                </Suspense>
              ) : null}
              <Suspense fallback={null}>
                <PwaPrompts />
              </Suspense>
            </FavoritesProvider>
          </CartProvider>
          {settings.french && settings.welcome ? <WelcomeModal dicts={{ en: {}, fr: await getFrenchDict() }} /> : null}
        </I18nProvider>
      </body>
    </html>
  );
}
