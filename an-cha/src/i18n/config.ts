export const locales = ['km', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'km';

export const localeMeta: Record<Locale, { label: string; htmlLang: string }> = {
  km: { label: 'ខ្មែរ', htmlLang: 'km' },
  en: { label: 'EN', htmlLang: 'en' },
};

/** hreflang + canonical for a path under /{locale}/ (e.g. 'menu/'), resolved against metadataBase */
export const alternatesFor = (locale: Locale, path = '') => ({
  canonical: `/${locale}/${path}`,
  languages: {
    ...Object.fromEntries(locales.map((l) => [localeMeta[l].htmlLang, `/${l}/${path}`])),
    'x-default': `/${defaultLocale}/${path}`,
  },
});

export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
