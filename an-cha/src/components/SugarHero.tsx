'use client';

import { useState } from 'react';
import Link from 'next/link';
import Cup from './Cup';
import { getProduct, sugarLevels } from '@/data/menu';
import { site } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

/** The one memorable moment: the visitor sets the sweetness and watches the cup change. */
export default function SugarHero({ locale, t }: { locale: Locale; t: Dict }) {
  const [sugar, setSugar] = useState<number>(30);
  const drink = getProduct('brown-sugar-fresh-milk')!;

  return (
    <section className="relative overflow-hidden">
      <div className="hero-grid mx-auto max-w-6xl px-4 pb-14 pt-8 md:px-6 md:pb-20 md:pt-14">
        <div style={{ gridArea: 'title' }}>
          <h1 className="hero-title whitespace-pre-line font-display text-[clamp(3rem,8vw,6.2rem)] font-semibold text-forest">
            {t.hero.title}
          </h1>
          <p className="mt-4 max-w-[34ch] text-lg text-bark/80">{t.hero.lead}</p>
        </div>

        <div className="flex justify-center" style={{ gridArea: 'cup' }}>
          <div className="relative w-full max-w-[340px]">
            <div aria-hidden className="absolute inset-x-[6%] bottom-[8%] h-[16%] rounded-[50%] bg-bark/10 blur-xl" />
            <Cup uid="hero" look={drink.look} sugar={sugar} ice={50} className="relative w-full" title={drink.name[locale]} />
            <p className="mt-1 text-center font-display text-lg text-bark/80 md:text-xl">
              {drink.name[locale]} · {sugar}%
            </p>
          </div>
        </div>

        <div style={{ gridArea: 'sugar' }}>
          <fieldset>
            <legend className="mb-3 text-sm text-bark/70">{t.hero.sugarLabel}</legend>
            <div className="flex flex-col gap-1.5 md:flex-row md:flex-wrap md:gap-2">
              {sugarLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input
                    type="radio"
                    name="hero-sugar"
                    value={lvl}
                    checked={sugar === lvl}
                    onChange={() => setSugar(lvl)}
                    className="peer sr-only"
                  />
                  <span className="chip block w-full py-1.5 text-center md:w-auto md:min-w-[64px] md:py-2 peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream">
                    {lvl}%
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 min-h-[1.75em] text-[15px] text-gold" aria-live="polite">
              {t.hero.sugarHint[sugar]}
            </p>
          </fieldset>
        </div>

        <div className="flex flex-wrap gap-3" style={{ gridArea: 'cta' }}>
            <Link href={`/${locale}/menu/`} className="btn-primary">{t.hero.cta}</Link>
            <a href={site.phoneHref} className="btn-ghost">{t.hero.call}</a>
        </div>
      </div>
    </section>
  );
}
