import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Customizer from '@/components/Customizer';
import ProductCard from '@/components/ProductCard';
import { drinkPhoto, getCategory, getProduct, products } from '@/data/menu';
import { getDict } from '@/i18n/dict';
import { alternatesFor, locales, type Locale } from '@/i18n/config';
import { site } from '@/data/site';

export const dynamicParams = false;
export const generateStaticParams = () =>
  locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })));

type Params = { params: { locale: Locale; slug: string } };

export const generateMetadata = ({ params }: Params): Metadata => {
  const p = getProduct(params.slug);
  if (!p) return {};
  const description = `${getCategory(p.category).name[params.locale]} · An cha 安茶`;
  return {
    title: p.name[params.locale],
    description,
    alternates: alternatesFor(params.locale, `menu/${p.slug}/`),
    openGraph: { title: `${p.name[params.locale]} — An cha 安茶`, description, images: ['/og-image.jpg', drinkPhoto(p)] },
  };
};

export default function ProductPage({ params }: Params) {
  const p = getProduct(params.slug);
  if (!p) notFound();
  const { locale } = params;
  const t = getDict(locale);
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name.en,
    category: getCategory(p.category).name.en,
    brand: { '@type': 'Brand', name: 'An cha' },
    image: `${site.baseUrl}${drinkPhoto(p)}`,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: p.price.toFixed(2),
      url: `${site.baseUrl}/${locale}/menu/${p.slug}/`,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-6">
      <Link href={`/${locale}/menu/`} className="inline-flex py-2 text-bark/70 hover:text-forest">
        ← {t.product.back}
      </Link>
      <div className="mt-4">
        <Customizer p={p} locale={locale} t={t} />
      </div>

      {related.length ? (
        <section className="mt-20">
          <h2 className="section-title">{t.product.related}</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.slug} p={r} locale={locale} t={t} />
            ))}
          </div>
        </section>
      ) : null}
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
