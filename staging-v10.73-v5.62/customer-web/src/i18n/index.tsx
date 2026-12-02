import React, { createContext, useContext } from 'react';
import ar from './ar';
import en from './en';
import runtimeAr from './runtime.ar';
import runtimeEn from './runtime.en';
import type { CCConfig, Locale } from '../config/schema';

export type Dictionary = Record<string, string>;

export const dictionaries: Record<Locale, Dictionary> = {
  ar: { ...ar, ...runtimeAr, 'auth.email': 'البريد الإلكتروني', 'auth.continue': 'متابعة', 'auth.password': 'كلمة المرور', 'auth.enterPassword': 'أدخل كلمة المرور', 'auth.signingIn': 'جاري الدخول…', 'auth.signIn': 'تسجيل الدخول', 'language.english': 'الإنجليزية' },
  en: { ...en, ...runtimeEn, 'auth.email': 'Email address', 'auth.continue': 'Continue', 'auth.password': 'Password', 'auth.enterPassword': 'Enter your password', 'auth.signingIn': 'Signing in…', 'auth.signIn': 'Sign in', 'language.english': 'English' },
};

/** Every key the interface can render. Used by tests/i18n.spec.ts. */
export const translationKeys = Object.keys(dictionaries.ar).sort();

/** Config copy overrides win over the bundled dictionary. */
export function buildDictionary(locale: Locale, config?: CCConfig): Dictionary {
  const overrides = Object.fromEntries(Object.entries(config?.copy?.[locale] ?? {}).filter(([, value]) => typeof value === 'string' && value.trim() !== ''));
  const cashLabel = locale === 'ar' && config?.quickDesign?.payment.cashLabel;
  return { ...dictionaries[locale], ...(config?.brand.currency?.[locale] ? { 'common.currency': config.brand.currency[locale] } : {}),
    ...overrides, ...(cashLabel ? { 'payment.cash': cashLabel } : {}) };
}

export const localeDir = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');

interface I18nCtx { locale: Locale; t: Dictionary; setLocale: (l: Locale) => void }
const I18nContext = createContext<I18nCtx>({ locale: 'ar', t: dictionaries.ar, setLocale: () => {} });

export function I18nProvider({ value, children }: { value: I18nCtx; children: React.ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
export function useI18n() { return useContext(I18nContext); }
