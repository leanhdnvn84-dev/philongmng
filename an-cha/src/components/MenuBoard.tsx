'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  categories,
  drinkPhoto,
  formatKHR,
  formatUSD,
  products,
  toppingPhoto,
  toppings,
  type Category,
  type Product,
} from '@/data/menu';
import { site } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

const TOPPINGS = 'toppings';

/**
 * One long menu: a sticky category list (left column on desktop, a scrolling
 * strip on phones) and every category below as its own section with a short
 * line and a grid of cut-out cups. The list follows the section in view.
 */
export default function MenuBoard({ locale, t }: { locale: Locale; t: Dict }) {
  const sections = [
    ...categories.map((c) => ({ id: c.id, label: c.name[locale], color: c.color })),
    { id: TOPPINGS, label: t.menu.toppingsTitle, color: '#B58B32' },
  ];
  const [active, setActive] = useState(sections[0].id);
  const stripRef = useRef<HTMLDivElement>(null);

  // highlight the section currently under the header
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  // keep the active chip visible in the phone strip
  useEffect(() => {
    const chip = stripRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    chip?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [active]);

  const desc = (c: Category) => {
    const from = Math.min(...products.filter((p) => p.category === c.id).map((p) => p.price));
    return (t.menu.catDesc[c.id] ?? '').replace('{from}', formatUSD(from));
  };

  return (
    <div className="md:grid md:grid-cols-[200px_1fr] md:gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
      {/* category list: sticky sidebar on desktop */}
      <aside className="hidden md:block">
        <nav aria-label={t.menu.categories} className="sticky top-[150px] border-r border-bark/10 pr-6">
          <ul className="space-y-1">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={active === s.id ? 'true' : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-[15px] transition-colors ${
                    active === s.id ? 'font-semibold text-forest' : 'text-bark/75 hover:text-forest'
                  }`}
                >
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform"
                    style={{ background: s.color, transform: active === s.id ? 'scale(1.35)' : undefined }}
                  />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-8 space-y-2">
            {site.social.messenger ? (
              <a href={site.social.messenger} target="_blank" rel="noopener noreferrer" className="btn-gold w-full justify-center text-[15px]">
                {t.menu.messenger}
              </a>
            ) : null}
            <a href={site.phoneHref} className="btn-ghost w-full justify-center text-[15px]">
              {site.phone}
            </a>
          </div>
        </nav>
      </aside>

      {/* category strip: sticky on phones */}
      <nav aria-label={t.menu.categories} className="sticky top-[81px] z-30 -mx-4 border-b border-bark/10 bg-cream/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div ref={stripRef} className="flex gap-2 overflow-x-auto">
          {sections.map((s) => (
            <a
              key={s.id}
              data-id={s.id}
              href={`#${s.id}`}
              className="flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[14px]"
              style={
                active === s.id
                  ? { background: '#263E35', borderColor: '#263E35', color: '#fff' }
                  : { background: '#fff', borderColor: 'rgba(53,39,31,0.14)', color: '#35271F' }
              }
            >
              <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: active === s.id ? '#fff' : s.color }} />
              {s.label}
            </a>
          ))}
        </div>
      </nav>

      {/* sections */}
      <div>
        {categories.map((c) => (
          <section key={c.id} id={c.id} className="mt-6 scroll-mt-[140px] rounded-[28px] px-4 py-7 first:mt-4 md:mt-8 md:scroll-mt-[120px] md:px-8 md:py-9 md:first:mt-0" style={{ background: c.tint }}>
            <h2 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight" style={{ color: c.ink }}>
              {c.name[locale]}
            </h2>
            <p className="mt-1 max-w-[60ch] text-[15px] text-bark/75">{desc(c)}</p>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:gap-x-8">
              {products
                .filter((p) => p.category === c.id)
                .map((p) => (
                  <li key={p.slug}>
                    <DrinkTile p={p} c={c} locale={locale} t={t} />
                  </li>
                ))}
            </ul>
          </section>
        ))}

        <section id={TOPPINGS} className="mt-8 scroll-mt-[140px] rounded-[28px] bg-white px-4 py-7 md:scroll-mt-[120px] md:px-8 md:py-9">
          <h2 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight text-[#7A5B1E]">
            {t.menu.toppingsTitle}
          </h2>
          <p className="mt-1 text-[15px] text-bark/75">{t.menu.toppingsDesc}</p>
          <ul className="mt-6 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5">
            {toppings.map((x) => (
              <li key={x.id} className="text-center">
                <img
                  src={toppingPhoto(x)}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                  className="mx-auto aspect-square w-full max-w-[120px] rounded-2xl object-cover"
                />
                <p className="mt-2 text-[13px] font-semibold uppercase leading-snug tracking-[0.04em] text-bark">{x.name[locale]}</p>
                <p className="text-[13px] text-bark/75">
                  +{formatUSD(x.price)} · {formatKHR(x.price)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function DrinkTile({ p, c, locale, t }: { p: Product; c: Category; locale: Locale; t: Dict }) {
  return (
    <Link href={`/${locale}/menu/${p.slug}/`} className="group block text-center">
      <div className="relative">
        {p.featured ? (
          <span className="absolute left-0 top-1 z-10 rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: c.ink }}>
            {t.menu.best}
          </span>
        ) : p.isNew ? (
          <span className="absolute left-0 top-1 z-10 rounded-full bg-forest px-2 py-0.5 text-[11px] text-white">{t.menu.new}</span>
        ) : null}
        <span
          aria-hidden
          className="absolute bottom-[3%] left-1/2 h-[7%] w-[58%] -translate-x-1/2 rounded-[50%] opacity-60 blur-md"
          style={{ background: c.color }}
        />
        <img
          src={drinkPhoto(p)}
          alt={p.name.en}
          width={360}
          height={480}
          loading="lazy"
          decoding="async"
          className="relative mx-auto aspect-[3/4] w-full max-w-[150px] object-contain sm:max-w-[220px] transition-transform duration-300 group-hover:-translate-y-1.5"
        />
      </div>
      <h3 className="mt-3 text-[14px] font-semibold uppercase leading-snug tracking-[0.04em] text-bark group-hover:text-forest md:text-[15px]">
        {p.name[locale]}
      </h3>
      <p className="mt-1 text-[14px]">
        <span className="font-semibold" style={{ color: c.ink }}>
          {formatUSD(p.price)}
        </span>
        <span className="text-bark/75"> · {formatKHR(p.price)}</span>
      </p>
      {p.no ? <p className="text-[12px] text-bark/70">#{p.no}</p> : null}
    </Link>
  );
}
