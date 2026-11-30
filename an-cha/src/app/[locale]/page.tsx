import Link from 'next/link';
import Hero from '@/components/Hero';
import SignatureDrinks, { Ornament } from '@/components/SignatureDrinks';
import ValueIcon from '@/components/ValueIcon';
import TeaHills from '@/components/TeaHills';
import StoreCard from '@/components/StoreCard';
import { categories, drinkPhoto, getCategory, products } from '@/data/menu';
import { storeJsonLd, stores } from '@/data/site';
import { getDict } from '@/i18n/dict';
import type { Locale } from '@/i18n/config';

const quickIcons: Record<string, string> = {
  menu: 'M7 3h10l-1.5 18h-7zM6 7h12',
  stores: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  story: 'M5 19C5 10 11 5 20 5c0 9-5 15-14 14M5 19l8-8',
  contact: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
};

export default function Home({ params }: { params: { locale: Locale } }) {
  const locale = params.locale;
  const t = getDict(locale);
  const featuredCats = ['brown-sugar', 'macchiato', 'tea'];
  const quick = [
    { k: 'menu', href: `/${locale}/menu/` },
    { k: 'stores', href: `/${locale}/stores/` },
    { k: 'story', href: `/${locale}/our-story/` },
    { k: 'contact', href: `/${locale}/contact/` },
  ] as const;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd()) }} />
      <Hero locale={locale} t={t} />

      {/* mobile quick access (mockup: Menu / Promotions / Stores / Member) */}
      <ul className="mx-auto grid max-w-md grid-cols-4 gap-2 px-4 pt-6 md:hidden">
        {quick.map((q) => (
          <li key={q.k}>
            <Link href={q.href} className="flex flex-col items-center gap-1.5 text-[13px] text-bark">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/60 bg-white text-[#8F6C25]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
                  <path d={quickIcons[q.k]} />
                </svg>
              </span>
              {t.look.quick[q.k]}
            </Link>
          </li>
        ))}
      </ul>

      {/* brand values */}
      <section className="hidden border-b border-bark/10 md:block">
        <ul className="mx-auto grid max-w-6xl grid-cols-5 divide-x divide-gold/25 px-6 py-7">
          {t.look.values.map((v, i) => (
            <li key={v.t} className="flex items-center gap-3 px-4">
              <ValueIcon i={i} />
              <span className="flex flex-col leading-snug">
                <span className="text-[15px] font-semibold text-forest">{v.t}</span>
                <span className="text-[13px] text-bark/70">{v.d}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <SignatureDrinks locale={locale} t={t} />

      {/* discover our tea */}
      <section className="mx-auto max-w-6xl px-4 pt-20 md:px-6">
        <h2 className="flex items-center justify-center gap-3 text-center font-display text-[clamp(1.9rem,4vw,2.8rem)] font-semibold text-forest">
          <Ornament /> {t.look.discoverTitle} <Ornament flip />
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {featuredCats.map((id) => {
            const c = getCategory(id);
            const sample = products.find((p) => p.category === id)!;
            return (
              <Link
                key={id}
                href={`/${locale}/menu/#${id}`}
                className="group flex items-center gap-4 rounded-2xl p-4 pr-5 transition hover:-translate-y-0.5"
                style={{ background: c.tint }}
              >
                <img src={drinkPhoto(sample)} alt="" width={360} height={480} loading="lazy" className="h-28 w-[84px] shrink-0 object-contain drop-shadow-[0_8px_10px_rgba(53,39,31,0.18)]" />
                <span className="flex-1">
                  <span className="block font-display text-2xl font-semibold" style={{ color: c.ink }}>{c.name[locale]}</span>
                  <span className="mt-1 block text-[14px] text-bark/80">{t.look.catBlurb[id]}</span>
                </span>
                <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ background: c.ink }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* our story */}
      <section className="mt-20 grid bg-[#F3EDDF] md:grid-cols-[1.05fr_1fr]">
        <TeaHills className="h-60 w-full md:h-full md:min-h-[340px]" />
        <div className="px-4 py-10 md:px-12 md:py-14">
          <p className="text-[15px] text-gold">{t.look.storyEyebrow}</p>
          <h2 className="mt-2 font-display text-[clamp(2rem,4vw,2.9rem)] font-semibold leading-tight text-forest">{t.look.storyTitle}</h2>
          <p className="mt-4 max-w-[48ch] text-bark/80">{t.home.storyBody}</p>
          <Link href={`/${locale}/our-story/`} className="btn-ghost mt-7 border-gold text-[#6E5219] hover:border-forest hover:text-forest">
            {t.home.storyCta}
          </Link>
        </div>
      </section>

      {/* find our store */}
      <section className="mx-auto mt-20 grid max-w-6xl gap-6 px-4 md:grid-cols-[0.8fr_1.2fr] md:items-center md:px-6">
        <div>
          <h2 className="flex items-center gap-3 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight text-forest">
            <svg width="30" height="36" viewBox="0 0 24 30" aria-hidden className="shrink-0">
              <path d="M12 29s-11-10-11-17.5A11 11 0 0 1 23 11.5C23 19 12 29 12 29z" fill="#B58B32" />
              <circle cx="12" cy="11.5" r="4" fill="#FAF7EF" />
            </svg>
            {t.home.visitTitle}
          </h2>
          <p className="mt-3 max-w-[40ch] text-bark/80">{t.home.visitBody}</p>
          <Link href={`/${locale}/stores/`} className="btn-primary mt-6">{t.nav.stores}</Link>
        </div>
        <StoreCard store={stores[0]} t={t} withMap />
      </section>
    </>
  );
}
