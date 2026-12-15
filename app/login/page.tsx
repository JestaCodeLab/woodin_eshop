import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthLayout } from "@/components/account/AuthLayout";
import { Header } from "@/components/layout/Header";
import { getAuthPhotos } from "@/lib/account-images";
import { accountsEnabled, getSession } from "@/lib/auth";
import { turnstileSiteKey } from "@/lib/turnstile";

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
        <Suspense fallback={<div aria-busy="true" className="content-wrap py-12 md:py-20"><div className="mx-auto h-72 max-w-[460px] animate-pulse bg-sand" /></div>}>
          <LoginContent />
        </Suspense>
      </main>
    </>
  );
}
