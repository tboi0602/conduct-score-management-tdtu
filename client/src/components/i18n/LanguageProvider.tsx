"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { messages, translations, type Locale } from "@/i18n";
import { getAuthSession } from "@/lib/auth-storage";
import { updateLanguage } from "@/services/auth";

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  message: (typeof messages)[Locale];
  translations: typeof translations;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("vi");
  const [storageLoaded, setStorageLoaded] = useState(false);

  useEffect(() => {
    const savedLocale = window.localStorage.getItem("locale");
    if (savedLocale === "vi" || savedLocale === "en") {
      setLocaleState(savedLocale);
    }
    setStorageLoaded(true);

    const handleAuthLocaleSync = (event: Event) => {
      const nextLocale = (event as CustomEvent<Locale>).detail;
      if (nextLocale === "vi" || nextLocale === "en") {
        setLocaleState(nextLocale);
      }
    };
    window.addEventListener("auth-locale-sync", handleAuthLocaleSync);
    return () => window.removeEventListener("auth-locale-sync", handleAuthLocaleSync);
  }, []);

  useEffect(() => {
    if (!storageLoaded) return;
    window.localStorage.setItem("locale", locale);
    document.documentElement.lang = locale;
  }, [locale, storageLoaded]);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    window.localStorage.setItem("locale", nextLocale);
    document.documentElement.lang = nextLocale;
    if (getAuthSession()) {
      void updateLanguage(nextLocale)
        .then(() => {
          window.localStorage.removeItem("locale_pending_sync");
        })
        .catch(() => {
          window.localStorage.setItem("locale_pending_sync", nextLocale);
        });
    }
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, message: messages[locale], translations }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}
