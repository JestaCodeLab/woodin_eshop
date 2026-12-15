import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthLayout } from "@/components/account/AuthLayout";
import { Header } from "@/components/layout/Header";
import { getAuthPhotos } from "@/lib/account-images";
import { accountsEnabled, getSession } from "@/lib/auth";
import { turnstileSiteKey } from "@/lib/turnstile";
import { LogoLoader } from "@/components/ui/LogoLoader";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Woodin account with a code sent to your email.",
  robots: { index: false },
};

async function LoginContent() {
  // Already signed in: nothing to do here.
  if (await getSession()) redirect("/account");
  const photos = await getAuthPhotos();
  return <AuthLayout enabled={accountsEnabled()} siteKey={turnstileSiteKey()} signIn={photos.signIn} register={photos.register} />;
}

export default function LoginPage() {
  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<LogoLoader label="Loading" className="min-h-[calc(100svh-190px)]" />}>
          <LoginContent />
        </Suspense>
      </main>
    </>
  );
}
