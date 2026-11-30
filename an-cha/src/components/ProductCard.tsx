import Link from 'next/link';
import Cup from './Cup';
import { formatUSD, type Product } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function ProductCard({ p, locale, t }: { p: Product; locale: Locale; t: Dict }) {
  return (
    <Link
      href={`/${locale}/menu/${p.slug}/`}
      className="group flex flex-col rounded-[22px] bg-white/70 p-4 ring-1 ring-bark/[0.07] transition hover:bg-white hover:ring-gold/40"
    >
      <div className="relative flex justify-center rounded-2xl bg-[#F1EBDD] px-6 pt-6">
        {p.bestSeller ? <span className="tag absolute left-3 top-3">{t.menu.best}</span> : null}
        {!p.bestSeller && p.isNew ? <span className="tag tag-new absolute left-3 top-3">{t.menu.new}</span> : null}
        <Cup uid={`card-${p.slug}`} look={p.look} className="h-40 w-auto transition-transform duration-300 group-hover:-translate-y-1" />
      </div>
      <h3 className="mt-4 font-display text-[22px] font-semibold leading-tight text-forest">{p.name[locale]}</h3>
      <p className="mt-1 line-clamp-2 text-[14px] text-bark/70">{p.short[locale]}</p>
      <p className="mt-auto pt-3 text-[15px] text-gold">
        <span className="text-bark/60">{t.menu.from} </span>
        <span className="font-semibold">{formatUSD(p.priceM)}</span>
      </p>
    </Link>
  );
}
