'use client';

import { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import CategoryTabs from './CategoryTabs';
import { categories, products } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function MenuGrid({ locale, t }: { locale: Locale; t: Dict }) {
  const [cat, setCat] = useState<string>('all');

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (categories.some((c) => c.id === h)) setCat(h);
  }, []);

  const pick = (id: string) => {
    setCat(id);
    history.replaceState(null, '', id === 'all' ? window.location.pathname : `#${id}`);
  };

  const list = cat === 'all' ? products : products.filter((p) => p.category === cat);

  return (
    <div>
      <div className="md:[&_[role=tablist]]:mx-0">
        <CategoryTabs locale={locale} first={{ id: 'all', label: t.menu.all }} value={cat} onChange={pick} label={t.menu.title} />
      </div>
      <h2 className="sr-only">{cat === 'all' ? t.menu.all : categories.find((c) => c.id === cat)?.name[locale]}</h2>
      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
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
