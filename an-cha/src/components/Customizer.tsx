'use client';

import { useMemo, useState } from 'react';
import Cup from './Cup';
import { formatUSD, getCategory, iceLevels, sugarLevels, toppings, type Product } from '@/data/menu';
import { site } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

type Size = 'M' | 'L';

/** total = (size price + toppings) × quantity */
export function lineTotal(p: Product, size: Size, toppingIds: string[], qty: number) {
  const base = size === 'M' ? p.priceM : p.priceL;
  const extra = toppings.filter((x) => toppingIds.includes(x.id)).reduce((s, x) => s + x.price, 0);
  return Math.round((base + extra) * qty * 100) / 100;
}

export default function Customizer({ p, locale, t }: { p: Product; locale: Locale; t: Dict }) {
  const [size, setSize] = useState<Size>('M');
  const [sugar, setSugar] = useState<number>(30);
  const [ice, setIce] = useState<number>(50);
  const [picked, setPicked] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  const total = lineTotal(p, size, picked, qty);

  const summary = useMemo(() => {
    const tops = toppings.filter((x) => picked.includes(x.id)).map((x) => x.name[locale]);
    return [
      `${t.product.orderLine}: ${p.name[locale]}${locale === 'en' ? '' : ` (${p.name.en})`}`,
      `${t.product.size}: ${size} · ${t.product.sugar}: ${sugar}% · ${t.product.ice}: ${t.product.iceNames[ice]}`,
      tops.length ? `${t.product.toppings}: ${tops.join(', ')}` : '',
      `${t.product.qty}: ${qty} · ${t.product.total}: ${formatUSD(total)}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [p, locale, t, size, sugar, ice, picked, qty, total]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {
      setCopied(false);
    }
  };

  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div
      className="accent-scope grid gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-14"
      style={{ ['--accent' as string]: getCategory(p.category).ink }}
    >
      <div className="md:sticky md:top-24 md:self-start">
        <div className="relative flex justify-center overflow-hidden rounded-[28px] px-8 pb-6 pt-10" style={{ background: getCategory(p.category).tint }}>
          <span aria-hidden className="absolute left-1/2 top-[14%] aspect-square w-[70%] -translate-x-1/2 rounded-full opacity-30" style={{ background: getCategory(p.category).color }} />
          <Cup uid={`detail-${p.slug}`} look={p.look} sugar={sugar} ice={ice} className="relative w-[min(56vw,300px)]" title={p.name[locale]} />
        </div>
      </div>

      <div>
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.05] text-forest">
          {p.name[locale]}
        </h1>
        {locale !== 'en' ? <p className="mt-1 text-bark/60">{p.name.en}</p> : null}
        <p className="mt-4 max-w-[52ch] text-[17px] text-bark/80">{p.short[locale]}</p>

        <div className="mt-8 space-y-7">
          <fieldset>
            <legend className="opt-legend">{t.product.size}</legend>
            <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
              {(['M', 'L'] as Size[]).map((s) => (
                <label key={s} className="cursor-pointer">
                  <input type="radio" name="size" className="peer sr-only" checked={size === s} onChange={() => setSize(s)} />
                  <span className="opt">
                    <span className="font-semibold">{s}</span>
                    <span className="text-sm opacity-80">{formatUSD(s === 'M' ? p.priceM : p.priceL)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">{t.product.sugar}</legend>
            <div className="flex flex-wrap gap-2">
              {sugarLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input type="radio" name="sugar" className="peer sr-only" checked={sugar === lvl} onChange={() => setSugar(lvl)} />
                  <span className="chip block min-w-[60px] text-center">
                    {lvl}%
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">{t.product.ice}</legend>
            <div className="flex flex-wrap gap-2">
              {iceLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input type="radio" name="ice" className="peer sr-only" checked={ice === lvl} onChange={() => setIce(lvl)} />
                  <span className="chip block text-center">
                    {t.product.iceNames[lvl]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">
              {t.product.toppings} <span className="font-normal text-bark/50">({t.product.optional})</span>
            </legend>
            <div className="divide-y divide-bark/10 rounded-2xl bg-white/70 ring-1 ring-bark/[0.07]">
              {toppings.map((x) => (
                <label key={x.id} className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={picked.includes(x.id)}
                      onChange={() => toggle(x.id)}
                      className="h-5 w-5 rounded" style={{ accentColor: getCategory(p.category).ink }}
                    />
                    {x.name[locale]}
                  </span>
                  <span className="text-bark/60">+{formatUSD(x.price)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4">
            <span className="opt-legend mb-0">{t.product.qty}</span>
            <div className="flex items-center rounded-full ring-1 ring-bark/15">
              <button type="button" aria-label={t.product.decrease} className="qty-btn" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                −
              </button>
              <output className="w-10 text-center text-lg" aria-live="polite">{qty}</output>
              <button type="button" aria-label={t.product.increase} className="qty-btn" onClick={() => setQty((q) => Math.min(20, q + 1))}>
                +
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-[22px] p-5 text-cream" style={{ background: getCategory(p.category).ink }}>
          <p className="text-sm text-leaf">{t.product.yourOrder}</p>
          <pre className="mt-2 whitespace-pre-wrap font-body text-[15px] leading-relaxed text-cream/90">{summary}</pre>
          <div className="mt-4 flex items-baseline justify-between border-t border-cream/15 pt-4">
            <span>{t.product.total}</span>
            <span className="font-display text-4xl font-semibold text-champagne">{formatUSD(total)}</span>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <a href={site.phoneHref} className="btn-gold justify-center">{t.product.call}</a>
            <button type="button" onClick={copy} className="btn-outline-light justify-center">{t.product.copy}</button>
          </div>
          <p className="mt-3 min-h-[1.5em] text-sm text-champagne" role="status">
            {copied ? t.product.copied : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
