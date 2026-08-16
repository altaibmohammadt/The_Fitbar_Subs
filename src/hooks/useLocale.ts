'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Locale,
  TranslationKey,
  LOCALE_STORAGE_KEY,
  getSavedLocale,
  t,
} from '@/lib/i18n';

export interface LocaleContextValue {
  locale: Locale;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

export const useLocale = (): LocaleContextValue => {
  const [locale, setLocale] = useState<Locale>(() => getSavedLocale());

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'en' ? 'ar' : 'en';
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const translate = useCallback((key: TranslationKey) => t(locale, key), [locale]);

  return { locale, toggleLocale, t: translate };
};
