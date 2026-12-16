"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CoverImage } from "@/components/ui/CoverImage";
import type { AuthPhoto } from "@/lib/account-images";
import { LoginForm, type AuthMode } from "./LoginForm";

/** Photo used for a page that has none set up in WordPress (Shop > Sign in & register). */
const STANDARD_PHOTO: AuthPhoto = { src: "/images/women-pink-dress-green-blouse.jpg", alt: "", pos: "50% 25%" };

/**
 * The sign-in / register screen: a photo on the left (large screens only) and the form on the right. Switching between Sign in and
 * Register changes the photo too, so each page can have its own.
 */
export function AuthLayout({ enabled, siteKey, signIn, register }: { enabled: boolean; siteKey: string | null; signIn: AuthPhoto | null; register: AuthPhoto | null }) {
  const params = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(params.get("mode") === "register" ? "register" : "login");
  const photos: { mode: AuthMode; photo: AuthPhoto }[] = [
    { mode: "login", photo: signIn ?? STANDARD_PHOTO },
    { mode: "register", photo: register ?? STANDARD_PHOTO },
  ];

  return (
    <div className="grid grid-cols-1 lg:min-h-[calc(100dvh-170px)] lg:grid-cols-2">
      {/* Large screens only (lazy, so phones never download them). Both are stacked and faded so switching is smooth. */}
      <div className="relative hidden overflow-hidden bg-espresso lg:block">
        {photos.map(({ mode: m, photo }) => (
          <div key={m} aria-hidden={mode !== m} className={`absolute inset-0 transition-opacity duration-500 ${mode === m ? "opacity-100" : "opacity-0"}`}>
            <CoverImage src={photo.src} alt={photo.alt} pos={photo.pos} sizes="50vw" />
          </div>
        ))}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brown/55 via-transparent to-transparent" />
      </div>

      <div className="content-wrap flex items-center py-12 md:py-20 lg:px-[clamp(40px,6vw,110px)]">
        <div className="mx-auto flex w-full max-w-[460px] flex-col gap-8">
          <LoginForm enabled={enabled} siteKey={siteKey} mode={mode} onModeChange={setMode} />
        </div>
      </div>
    </div>
  );
}
