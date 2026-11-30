export const locales = ['km', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'km';

export const localeMeta: Record<Locale, { label: string; htmlLang: string }> = {
  km: { label: 'ខ្មែរ', htmlLang: 'km' },
  en: { label: 'EN', htmlLang: 'en' },
};

export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
