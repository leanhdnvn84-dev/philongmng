import type { Metadata } from 'next';
import MenuBoard from '@/components/MenuBoard';
import { getDict } from '@/i18n/dict';
import { alternatesFor, type Locale } from '@/i18n/config';

export const generateMetadata = ({ params }: { params: { locale: Locale } }): Metadata => ({
  title: getDict(params.locale).menu.title,
  alternates: alternatesFor(params.locale, 'menu/'),
});

export default function MenuPage({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 md:px-6 md:pt-14">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.2rem)] font-semibold leading-none text-forest">{t.menu.title}</h1>
      <p className="mt-4 max-w-[52ch] text-lg text-bark/75">{t.menu.lead}</p>
      <div className="mt-6 md:mt-12">
        <MenuBoard locale={params.locale} t={t} />
      </div>
    </div>
  );
}
