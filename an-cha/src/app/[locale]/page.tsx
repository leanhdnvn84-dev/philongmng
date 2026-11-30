import Link from 'next/link';
import SugarHero from '@/components/SugarHero';
import ProductCard from '@/components/ProductCard';
import Cup from '@/components/Cup';
import StoreCard from '@/components/StoreCard';
import { categories, products } from '@/data/menu';
import { stores } from '@/data/site';
import { getDict } from '@/i18n/dict';
import type { Locale } from '@/i18n/config';

export default function Home({ params }: { params: { locale: Locale } }) {
  const locale = params.locale;
  const t = getDict(locale);
  const favourites = products.filter((p) => p.bestSeller).slice(0, 4);

  return (
    <>
      <SugarHero locale={locale} t={t} />

      <section className="border-y border-bark/10 bg-forest py-5 text-center">
        <p className="px-4 font-display text-[clamp(1.25rem,3vw,1.75rem)] italic text-champagne">{t.slogan}</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20 md:px-6">
        <h2 className="section-title">{t.home.categoriesTitle}</h2>
        <ul className="-mx-4 mt-8 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {categories.map((c) => {
            const sample = products.find((p) => p.category === c.id)!;
            return (
              <li key={c.id} className="w-[38vw] shrink-0 sm:w-44 md:w-auto">
                <Link
                  href={`/${locale}/menu/#${c.id}`}
                  className="flex flex-col items-center rounded-[22px] bg-white/60 px-3 pb-4 pt-5 ring-1 ring-bark/[0.07] transition hover:ring-gold/50"
                >
                  <Cup uid={`cat-${c.id}`} look={sample.look} className="h-24 w-auto" />
                  <span className="mt-3 text-center font-display text-xl font-semibold text-forest">{c.name[locale]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="section-title">{t.home.favouritesTitle}</h2>
          <Link href={`/${locale}/menu/`} className="text-forest underline decoration-gold underline-offset-4 hover:text-gold">
            {t.home.viewAll}
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {favourites.map((p) => (
            <ProductCard key={p.slug} p={p} locale={locale} t={t} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-24 md:px-6">
        <h2 className="section-title">{t.home.howTitle}</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3 md:gap-10">
          {t.home.howSteps.map((s, i) => (
            <li key={s.t} className="border-t-2 border-gold pt-5">
              <span className="font-display text-5xl font-semibold text-gold/70">{i + 1}</span>
              <h3 className="mt-2 text-lg font-semibold text-forest">{s.t}</h3>
              <p className="mt-1 max-w-[36ch] text-bark/75">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-24 grid max-w-6xl gap-10 px-4 md:grid-cols-2 md:px-6">
        <div className="rounded-[28px] bg-forest p-8 text-cream md:p-12">
          <h2 className="font-display text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-tight text-champagne">
            {t.home.storyTitle}
          </h2>
          <p className="mt-5 max-w-[46ch] text-cream/85">{t.home.storyBody}</p>
          <Link href={`/${locale}/our-story/`} className="btn-outline-light mt-8">{t.home.storyCta}</Link>
        </div>
        <div>
          <h2 className="section-title">{t.home.visitTitle}</h2>
          <div className="mt-6">
            <StoreCard store={stores[0]} t={t} />
          </div>
        </div>
      </section>
    </>
  );
}
