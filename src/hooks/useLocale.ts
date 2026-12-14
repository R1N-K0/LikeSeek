import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Locale } from "@/types/video";
import {
  MESSAGES,
  resolveInitialLocale,
  setStoredLocale,
  subscribeLocale,
  type Messages,
} from "@/lib/i18n";

export interface LocaleState {
  locale: Locale;
  messages: Messages;
  toggleLocale: () => void;
}

const getServerLocale = (): Locale => "en";

/** UI locale (auto-detected, manually overridable, persisted in localStorage). */
export function useLocale(): LocaleState {
  const locale = useSyncExternalStore(
    subscribeLocale,
    resolveInitialLocale,
    getServerLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const toggleLocale = useCallback(() => {
    setStoredLocale(locale === "en" ? "ja" : "en");
  }, [locale]);

  return { locale, messages: MESSAGES[locale], toggleLocale };
}
