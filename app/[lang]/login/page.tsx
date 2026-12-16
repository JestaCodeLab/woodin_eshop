import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthLayout } from "@/components/account/AuthLayout";
import { Header } from "@/components/layout/Header";
import { getAuthPhotos } from "@/lib/account-images";
import { accountsEnabled, getSession } from "@/lib/auth";
import { localizeHref } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { turnstileSiteKey } from "@/lib/turnstile";
import { LogoLoader } from "@/components/ui/LogoLoader";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Sign in"), description: t("Sign in to your Woodin account with a code sent to your email."), robots: { index: false } };
}

async function LoginContent() {
  // Already signed in: nothing to do here.
  const { locale } = await getI18n();
  if (await getSession()) redirect(localizeHref("/account", locale));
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
