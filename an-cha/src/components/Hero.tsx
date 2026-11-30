'use client';

import { useState } from 'react';
import Link from 'next/link';
import Cup from './Cup';
import Leaves, { leftCluster, rightCluster } from './Leaves';
import { getCategory, getProduct, sugarLevels } from '@/data/menu';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

const TRIO = ['brown-sugar-fresh-milk', 'matcha-foam', 'sweet-potato-milk-tea'];

/** Banner in the spirit of the mockups: three signature cups + slogan; sugar chips change all cups. */
export default function Hero({ locale, t }: { locale: Locale; t: Dict }) {
  const [sugar, setSugar] = useState(30);
  const drinks = TRIO.map((s) => getProduct(s)!);

  return (
    <section className="hero-bg relative overflow-hidden">
      <Leaves items={leftCluster} className="pointer-events-none absolute -left-10 top-0 hidden h-[110%] w-64 opacity-80 md:block" />
      <Leaves items={rightCluster} className="pointer-events-none absolute -right-14 top-0 h-[80%] w-40 opacity-70 md:h-[110%] md:w-64" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pb-10 pt-6 md:grid-cols-[1fr_1.15fr] md:gap-4 md:px-6 md:pb-14 md:pt-10">
        {/* cups */}
        <div className="order-1 md:order-2">
          <div className="relative mx-auto flex max-w-[600px] items-end justify-center">
            {drinks.map((d, i) => (
              <Link
                key={d.slug}
                href={`/${locale}/menu/${d.slug}/`}
                className={`relative -mx-[2%] block w-[34%] transition-transform hover:-translate-y-1 ${i === 1 ? 'z-10 -translate-y-[6%] w-[36%]' : ''}`}
                aria-label={d.name[locale]}
              >
                <span
                  aria-hidden
                  className="absolute left-1/2 top-[18%] aspect-square w-[92%] -translate-x-1/2 rounded-full"
                  style={{ background: getCategory(d.category).color, opacity: 0.55 }}
                />
                <Cup uid={`hero-${i}`} look={d.look} sugar={sugar} ice={50} className="relative w-full drop-shadow-[0_14px_18px_rgba(53,39,31,0.18)]" />
              </Link>
            ))}
            <div aria-hidden className="absolute -bottom-1 left-[6%] right-[6%] h-6 rounded-[50%] bg-bark/15 blur-md" />
          </div>
        </div>

        {/* copy */}
        <div className="order-2 text-center md:order-1 md:text-left">
          <p className="font-display text-lg text-bark/80 md:text-xl">{t.look.brandFull}</p>
          <h1 className="hero-title mt-2 whitespace-pre-line font-display text-[clamp(2.8rem,7.4vw,5.6rem)] font-semibold italic text-forest">
            {t.look.heroTitle}
          </h1>
          <p className="mt-3 text-lg text-bark/80">{t.slogan}</p>

          <fieldset className="mt-6">
            <legend className="mx-auto mb-2 text-sm text-bark/70 md:mx-0">{t.hero.sugarLabel}</legend>
            <div className="flex justify-center gap-1.5 md:justify-start">
              {sugarLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input type="radio" name="hero-sugar" className="peer sr-only" checked={sugar === lvl} onChange={() => setSugar(lvl)} />
                  <span className="chip block bg-white px-3 py-1.5 text-[14px] peer-checked:border-[#C92F66] peer-checked:bg-[#C92F66] peer-checked:text-white">
                    {lvl}%
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 min-h-[1.6em] text-[14px] font-medium text-[#B0285A]" aria-live="polite">{t.hero.sugarHint[sugar]}</p>
          </fieldset>

          <Link href={`/${locale}/menu/`} className="btn-gold mt-5">
            <CupIcon /> {t.look.orderNow}
          </Link>
        </div>
      </div>
    </section>
  );
}

function CupIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="mr-2" aria-hidden>
      <path d="M6 7h12l-1.4 13a1 1 0 0 1-1 .9H8.4a1 1 0 0 1-1-.9zM5 7h14M12 7l2-4" />
    </svg>
  );
}
