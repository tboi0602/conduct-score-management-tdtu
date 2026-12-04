"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { routeTitleMessages, type Locale } from "@/i18n";

function getRouteTitle(pathname: string, locale: Locale): string {
  const exactTitle = routeTitleMessages[locale][pathname];
  if (exactTitle) return exactTitle;

  if (/^\/admin\/attendance\/[^/]+$/.test(pathname)) {
    return routeTitleMessages[locale].attendanceDetail;
  }
  if (/^\/admin\/conduct-scores\/[^/]+$/.test(pathname)) {
    return routeTitleMessages[locale].conductScoreDetail;
  }

  return routeTitleMessages[locale]["/"];
}

export function RouteTitle() {
  const pathname = usePathname();
  const { locale } = useLanguage();

  useEffect(() => {
    document.title = getRouteTitle(pathname, locale);
  }, [locale, pathname]);

  return null;
}
