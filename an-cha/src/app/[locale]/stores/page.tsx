import type { Metadata } from 'next';
import StoreCard from '@/components/StoreCard';
import { stores } from '@/data/site';
import { getDict } from '@/i18n/dict';
import type { Locale } from '@/i18n/config';

export const generateMetadata = ({ params }: { params: { locale: Locale } }): Metadata => ({
  title: getDict(params.locale).stores.title,
});

export default function StoresPage({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  const jsonLd = stores.map((s) => ({
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    name: s.name,
    address: s.address,
    telephone: s.phone,
    servesCuisine: 'Taiwanese milk tea',
  }));
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 md:px-6">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.2rem)] font-semibold leading-none text-forest">{t.stores.title}</h1>
      <p className="mt-4 text-lg text-bark/75">{t.stores.lead}</p>
      <div className="mt-10 grid gap-6">
        {stores.map((s) => (
          <StoreCard key={s.id} store={s} t={t} withMap />
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
