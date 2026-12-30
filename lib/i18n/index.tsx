'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { en, type MessageKey, type Messages } from './en';
import { hi } from './hi';
import { pa } from './pa';
import { fr } from './fr';

export type AppLanguage = 'en' | 'hi' | 'pa' | 'fr';

const CATALOG: Record<AppLanguage, Messages> = { en, hi, pa, fr };
const STORAGE_KEY = 'canada-chat-language';

interface I18nContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (key: MessageKey) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: (key) => en[key],
});

export function useI18n() {
  return useContext(I18nContext);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'en' || stored === 'hi' || stored === 'pa' || stored === 'fr') {
        setLanguageState(stored);
        document.documentElement.lang = stored === 'pa' ? 'pa' : stored;
      }
    } catch {
      // Keep English if storage is unavailable.
    }
  }, []);

  const setLanguage = (next: AppLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
    document.documentElement.lang = next;
  };

  const value = useMemo<I18nContextValue>(() => ({
    language,
    setLanguage,
    t: (key) => CATALOG[language][key] ?? en[key],
  }), [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function catalogFor(language: AppLanguage): Messages {
  return CATALOG[language];
}
