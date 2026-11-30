'use client';

import { useState } from 'react';
import Link from 'next/link';
import Cup from './Cup';
import { categories, formatUSD, products } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export function Ornament({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="40" height="18" viewBox="0 0 40 18" aria-hidden className={flip ? '-scale-x-100' : ''}>
      <path d="M2 14 C12 2 26 2 38 9 C26 14 12 16 2 14Z" fill="#6C8A4A" />
      <path d="M8 13 C18 8 28 8 36 9" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" fill="none" />
    </svg>
  );
}

export default function SignatureDrinks({ locale, t }: { locale: Locale; t: Dict }) {
  const [tab, setTab] = useState('best');
  const tabs = [{ id: 'best', label: t.look.bestTab }, ...categories.map((c) => ({ id: c.id, label: c.name[locale] }))];
  const list = (tab === 'best' ? products.filter((p) => p.bestSeller) : products.filter((p) => p.category === tab)).slice(0, 5);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 md:px-6">
      <h2 className="flex items-center justify-center gap-3 text-center font-display text-[clamp(1.9rem,4vw,2.8rem)] font-semibold text-forest">
        <Ornament /> {t.look.signatureTitle} <Ornament flip />
      </h2>

      <div className="-mx-4 mt-6 overflow-x-auto px-4">
        <div className="mx-auto flex w-max gap-1 rounded-full bg-[#EFE9DA] p-1" role="tablist" aria-label={t.look.signatureTitle}>
          {tabs.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-[14px] transition-colors ${tab === x.id ? 'bg-forest text-cream' : 'text-bark/80 hover:text-forest'}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      <div className="-mx-4 mt-8 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:px-0">
        {list.map((p) => (
          <article key={p.slug} className="relative w-[44vw] shrink-0 snap-start rounded-2xl bg-white p-3 shadow-[0_6px_22px_rgba(53,39,31,0.07)] sm:w-52 md:w-auto">
            {p.bestSeller ? <span className="ribbon">{t.menu.best}</span> : p.isNew ? <span className="ribbon ribbon-new">{t.menu.new}</span> : null}
            <Link href={`/${locale}/menu/${p.slug}/`} className="block">
              <div className="flex justify-center rounded-xl bg-gradient-to-b from-[#F7F2E6] to-[#EFE6D2] pb-2 pt-5">
                <Cup uid={`sig-${p.slug}`} look={p.look} className="h-36 w-auto" />
              </div>
              <h3 className="mt-3 min-h-[2.6em] text-[15px] font-medium leading-snug text-bark">{p.name[locale]}</h3>
            </Link>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-lg font-semibold text-gold">{formatUSD(p.priceM)}</span>
              <Link
                href={`/${locale}/menu/${p.slug}/`}
                aria-label={`${t.look.chooseOptions} ${p.name[locale]}`}
                className="grid h-9 w-9 place-items-center rounded-lg bg-gold text-white transition hover:bg-[#9f7a2b]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
