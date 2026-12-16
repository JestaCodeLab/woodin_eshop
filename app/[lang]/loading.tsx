"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { LogoLoader } from "@/components/ui/LogoLoader";

/** Shown while a route that needs request-time data is being prepared. */
export default function Loading() {
  const { t } = useI18n();
  return <LogoLoader label={t("Loading")} className="min-h-[calc(100svh-190px)]" />;
}
