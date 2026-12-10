"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useI18n } from "./I18nProvider";

/** next/link that keeps the visitor in their language. Use this instead of next/link. */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const { href: localize } = useI18n();
  return <NextLink {...props} href={typeof href === "string" ? localize(href) : href} />;
}
