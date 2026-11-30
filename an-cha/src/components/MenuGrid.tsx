'use client';

import { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { categories, products } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function MenuGrid({ locale, t }: { locale: Locale; t: Dict }) {
  const [cat, setCat] = useState<string>('all');

  // allow deep links like /menu/#matcha
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (categories.some((c) => c.id === h)) setCat(h);
  }, []);

  const pick = (id: string) => {
    setCat(id);
    history.replaceState(null, '', id === 'all' ? window.location.pathname : `#${id}`);
  };

  const list = cat === 'all' ? products : products.filter((p) => p.category === cat);
  const tabs = [{ id: 'all', label: t.menu.all }, ...categories.map((c) => ({ id: c.id, label: c.name[locale] }))];

  return (
    <div>
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="flex w-max gap-2 pb-2" role="tablist" aria-label={t.menu.title}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={cat === tab.id}
              onClick={() => pick(tab.id)}
              className={`chip whitespace-nowrap ${cat === tab.id ? 'border-forest bg-forest text-cream' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.slug} p={p} locale={locale} t={t} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-bark/70">{t.menu.empty}</p>
      )}
    </div>
  );
}
