import Link from 'next/link';
import { drinkPhoto, formatKHR, formatUSD, getCategory, type Product } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

/** Card coloured by the drink's category: tint background, vivid disc behind the cup, dark ink for text. */
export default function ProductCard({ p, locale, t }: { p: Product; locale: Locale; t: Dict }) {
  const c = getCategory(p.category);
  return (
    <article className="relative flex flex-col rounded-[22px] bg-white p-3 shadow-[0_8px_24px_rgba(53,39,31,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(53,39,31,0.12)]">
      {p.featured ? (
        <span className="ribbon" style={{ background: c.ink }}>{t.menu.best}</span>
      ) : p.isNew ? (
        <span className="ribbon" style={{ background: '#263E35' }}>{t.menu.new}</span>
      ) : null}
      <Link href={`/${locale}/menu/${p.slug}/`} className="group block">
        <div className="relative overflow-hidden rounded-2xl px-3 pt-3" style={{ background: c.tint }}>
          <span aria-hidden className="absolute bottom-[6%] left-1/2 h-[10%] w-[70%] -translate-x-1/2 rounded-[50%] bg-bark/15 blur-md" />
          <img
            src={drinkPhoto(p)}
            alt={p.name.en}
            width={360}
            height={480}
            loading="lazy"
            decoding="async"
            className="relative aspect-[3/4] w-full object-contain transition-transform duration-300 group-hover:-translate-y-1"
          />
        </div>
        <h3 className="mt-3 font-display text-[20px] font-semibold leading-snug text-forest">{p.name[locale]}</h3>
        <p className="text-[13px] text-bark/60">{p.no ? `#${p.no} · ` : ''}{c.name[locale]}</p>
      </Link>
      <div className="mt-auto flex items-center justify-between pt-3">
        <span className="flex flex-col leading-tight" style={{ color: c.ink }}>
          <span className="text-lg font-semibold">{formatUSD(p.price)}</span>
          <span className="text-[12px] font-medium opacity-80">{formatKHR(p.price)}</span>
        </span>
        <Link
          href={`/${locale}/menu/${p.slug}/`}
          aria-label={`${t.look.chooseOptions} ${p.name[locale]}`}
          className="grid h-11 w-11 place-items-center rounded-xl text-white transition hover:brightness-110"
          style={{ background: c.ink }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      </div>
    </article>
  );
}
