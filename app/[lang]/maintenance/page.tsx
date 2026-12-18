import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { getI18n } from "@/lib/i18n/server";
import { Countdown } from "@/components/maintenance/Countdown";
import { LOGO } from "@/lib/images";
import { SOCIAL_LINKS } from "@/lib/social";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Back soon"), description: t("The Woodin website is being updated. We will be back very soon."), robots: { index: false, follow: false } };
}

/**
 * What comes under the text, read per request so it can change without a rebuild: a live countdown when MAINTENANCE_UNTIL is a
 * future date and time (e.g. 2026-12-20T09:00:00Z), otherwise the MAINTENANCE_BACK line, otherwise a plain "back soon".
 */
async function BackIn() {
  await connection();
  const { t } = await getI18n();
  const until = process.env.MAINTENANCE_UNTIL?.trim();
  if (until && Number.isFinite(new Date(until).getTime()) && new Date(until).getTime() > Date.now()) {
    return (
      <div className="flex flex-col items-center gap-3.5">
        <span className="label-caps tracking-[0.26em] text-[#e9c77f]">{t("We will be back in")}</span>
        <Countdown until={new Date(until).toISOString()} />
      </div>
    );
  }
  return <p className="m-0 text-[17px] font-medium text-[#e9c77f]">{process.env.MAINTENANCE_BACK?.trim() || t("We will be back very soon.")}</p>;
}

/**
 * Shown to every visitor while MAINTENANCE_MODE is on (see proxy.ts). A full-screen layer, so the site's footer and bars
 * underneath never show through. The wording speaks to people who only know the regular Woodin website.
 */
export default async function MaintenancePage() {
  const { t } = await getI18n();
  return (
    <main data-maintenance="true" className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto bg-brown px-6 py-12 text-center text-ivory">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gold-btn" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-24 h-[420px] w-[420px] rounded-full border border-ivory/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-40 h-[620px] w-[620px] rounded-full border border-ivory/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 -top-28 h-[380px] w-[380px] rounded-full border border-ivory/10" />

      <div className="relative flex max-w-[560px] flex-col items-center gap-6">
        <Image src={LOGO.wordmarkWhite.src} width={LOGO.wordmarkWhite.width} height={LOGO.wordmarkWhite.height} alt="Woodin" priority unoptimized className="h-auto w-[200px] md:w-[250px]" />
        <span className="label-caps tracking-[0.3em] text-[#e9c77f]">{t("Website update")}</span>
        <h1 className="m-0 font-display text-[clamp(38px,7vw,64px)] font-normal leading-[1.03]">
          {t("We are making some")} <span className="italic text-[#e9c77f]">{t("improvements")}</span>
        </h1>
        <p className="m-0 max-w-[460px] text-[18px] font-light leading-[1.7] text-[#e9ded0]">
          {t("The Woodin website is getting an upgrade so we can serve you better. Thank you for your patience. We will be back very soon.")}
        </p>
        <div className="mt-2">
          <Suspense fallback={<div aria-hidden="true" className="h-[112px]" />}>
            <BackIn />
          </Suspense>
        </div>
        {SOCIAL_LINKS.length > 0 ? (
          <div className="mt-4 flex flex-col items-center gap-3 border-t border-ivory/20 pt-6">
            <span className="label-caps tracking-[0.22em] text-[#e9ded0]">{t("Follow us for news")}</span>
            <ul className="m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-2 p-0">
              {SOCIAL_LINKS.map((l) => (
                <li key={l.key}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-[16px] text-ivory underline underline-offset-[6px] hover:text-[#e9c77f]">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </main>
  );
}
