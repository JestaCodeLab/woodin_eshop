import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { LOGO } from "@/lib/images";
import { SOCIAL_LINKS } from "@/lib/social";

export const metadata: Metadata = {
  title: "Back soon",
  description: "The Woodin shop is being updated. We will be back very soon.",
  robots: { index: false, follow: false },
};

/** Optional extra line from MAINTENANCE_BACK, read per request so it can be changed without a rebuild. */
async function BackLine() {
  await connection();
  const line = process.env.MAINTENANCE_BACK?.trim();
  return <p className="m-0 mt-2 text-[17px] font-medium text-[#e9c77f]">{line || "We will be back very soon."}</p>;
}

/**
 * Shown to every visitor while MAINTENANCE_MODE is on (see proxy.ts). A full-screen layer, so the site's footer and bars
 * underneath never show through.
 */
export default function MaintenancePage() {
  return (
    <main className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto bg-brown px-6 py-12 text-center text-ivory">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gold-btn" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-24 h-[420px] w-[420px] rounded-full border border-ivory/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-40 h-[620px] w-[620px] rounded-full border border-ivory/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 -top-28 h-[380px] w-[380px] rounded-full border border-ivory/10" />

      <div className="relative flex max-w-[560px] flex-col items-center gap-6">
        <Image src={LOGO.wordmarkWhite.src} width={LOGO.wordmarkWhite.width} height={LOGO.wordmarkWhite.height} alt="Woodin" priority className="h-auto w-[200px] md:w-[250px]" />
        <span className="label-caps tracking-[0.3em] text-[#e9c77f]">Shop update</span>
        <h1 className="m-0 font-display text-[clamp(38px,7vw,64px)] font-normal leading-[1.03]">
          We are giving the shop <span className="italic text-[#e9c77f]">a fresh look</span>
        </h1>
        <p className="m-0 max-w-[460px] text-[18px] font-light leading-[1.7] text-[#e9ded0]">
          Woodin wax prints and ready-to-wear are getting ready for you. Thank you for your patience while we put the finishing touches on.
        </p>
        <div>
          <Suspense fallback={<p className="m-0 mt-2 text-[17px] font-medium text-[#e9c77f]">We will be back very soon.</p>}>
            <BackLine />
          </Suspense>
        </div>
        {SOCIAL_LINKS.length > 0 ? (
          <div className="mt-4 flex flex-col items-center gap-3 border-t border-ivory/20 pt-6">
            <span className="label-caps tracking-[0.22em] text-[#e9ded0]">Follow us for news</span>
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
