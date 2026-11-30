'use client';

import { useState } from 'react';
import ProductCard from './ProductCard';
import CategoryTabs from './CategoryTabs';
import { products } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export function Ornament({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="40" height="18" viewBox="0 0 40 18" aria-hidden className={flip ? '-scale-x-100' : ''}>
      <path d="M2 14 C12 2 26 2 38 9 C26 14 12 16 2 14Z" fill="#B58B32" />
      <path d="M8 13 C18 8 28 8 36 9" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" fill="none" />
    </svg>
  );
}

export default function SignatureDrinks({ locale, t }: { locale: Locale; t: Dict }) {
  const [tab, setTab] = useState('best');
  const list = (tab === 'best' ? products.filter((p) => p.bestSeller) : products.filter((p) => p.category === tab)).slice(0, 4);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 md:px-6">
      <h2 className="flex items-center justify-center gap-3 text-center font-display text-[clamp(1.9rem,4vw,2.8rem)] font-semibold text-forest">
        <Ornament /> {t.look.signatureTitle} <Ornament flip />
      </h2>
      <div className="mt-6">
        <CategoryTabs locale={locale} first={{ id: 'best', label: t.look.bestTab }} value={tab} onChange={setTab} label={t.look.signatureTitle} />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.slug} p={p} locale={locale} t={t} />
        ))}
      </div>
    </section>
  );
}
