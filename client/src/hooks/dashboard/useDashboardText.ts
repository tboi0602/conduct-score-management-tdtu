"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { dashboardMessages } from "@/i18n/dashboard-messages";

/** Dashboard copy and the number locale for the current language. */
export function useDashboardText() {
  const { locale } = useLanguage();
  return {
    locale,
    t: dashboardMessages[locale],
    numberLocale: locale === "vi" ? "vi-VN" : "en-US",
  };
}
