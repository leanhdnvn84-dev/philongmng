'use client';

import { useMemo, useState } from 'react';
import Cup from './Cup';
import {
  formatKHR,
  formatUSD,
  getCategory,
  iceLevels,
  otherLocale,
  sugarLevels,
  toppings,
  type Product,
} from '@/data/menu';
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

/** Sugar cubes: one stroke cube per level step, so 0% shows an empty outline. */
function SugarIcon({ level }: { level: number }) {
  const n = { 0: 0, 30: 1, 50: 2, 70: 3, 100: 4 }[level] ?? 0;
  const spots: [number, number][] = [[4, 12], [12, 12], [8, 5], [16, 5]];
  return (
    <svg width="26" height="22" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      {n === 0 ? <rect x="7" y="7" width="10" height="10" rx="1.5" strokeDasharray="2 2" /> : null}
      {spots.slice(0, n).map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="7" height="7" rx="1.2" />
      ))}
    </svg>
  );
}

function IceIcon({ level }: { level: number }) {
  const n = { 0: 0, 30: 1, 50: 2, 100: 3 }[level] ?? 0;
  return (
    <svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      {n === 0 ? <path d="M6 6l14 12M20 6L6 18" opacity="0.6" /> : null}
      {n >= 1 ? <rect x="4" y="10" width="8" height="8" rx="2" transform="rotate(-8 8 14)" /> : null}
      {n >= 2 ? <rect x="14" y="10" width="8" height="8" rx="2" transform="rotate(10 18 14)" /> : null}
      {n >= 3 ? <rect x="9" y="2" width="8" height="8" rx="2" transform="rotate(4 13 6)" /> : null}
    </svg>
  );
}

function CupSizeIcon({ big }: { big: boolean }) {
  return (
    <svg width={big ? 26 : 22} height={big ? 30 : 26} viewBox="0 0 24 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
      <path d="M3 4h18l-2.4 21a1.5 1.5 0 0 1-1.5 1.3H6.9a1.5 1.5 0 0 1-1.5-1.3z" />
      <path d="M3 9h18" />
    </svg>
  );
}

export default function Customizer({ p, locale, t }: { p: Product; locale: Locale; t: Dict }) {
  const [size, setSize] = useState<Size>('M');
  const [sugar, setSugar] = useState<number>(30);
  const [ice, setIce] = useState<number>(50);
  const [picked, setPicked] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const cat = getCategory(p.category);
  const alt = otherLocale(locale);

  const total = lineTotal(p, size, picked, qty);

  const summary = useMemo(() => {
    const tops = toppings.filter((x) => picked.includes(x.id)).map((x) => x.name[locale]);
    return [
      `${t.product.orderLine}: ${p.name[locale]} (${p.name[alt]})`,
      `${t.product.size}: ${size} · ${t.product.sugar}: ${sugar}% · ${t.product.ice}: ${t.product.iceNames[ice]}`,
      tops.length ? `${t.product.toppings}: ${tops.join(', ')}` : '',
      `${t.product.qty}: ${qty} · ${t.product.total}: ${formatUSD(total)} | ${formatKHR(total)}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [p, locale, alt, t, size, sugar, ice, picked, qty, total]);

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
      style={{ ['--accent' as string]: cat.ink }}
    >
      <div className="md:sticky md:top-24 md:self-start">
        <div className="relative flex justify-center overflow-hidden rounded-[28px] px-8 pb-6 pt-10" style={{ background: cat.tint }}>
          <span aria-hidden className="absolute left-1/2 top-[14%] aspect-square w-[70%] -translate-x-1/2 rounded-full opacity-30" style={{ background: cat.color }} />
          <Cup uid={`detail-${p.slug}`} look={p.look} sugar={sugar} ice={ice} className="relative w-[min(56vw,300px)]" title={p.name[locale]} />
        </div>
      </div>

      <div>
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.1] text-forest">{p.name[locale]}</h1>
        <p className="mt-1 text-[17px] text-bark/65">{p.name[alt]}</p>
        <p className="mt-3 max-w-[52ch] text-[16px] text-bark/80">{p.short[locale]}</p>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold" style={{ color: cat.ink }}>
          <span>{formatUSD(p.priceM)}</span>
          <span aria-hidden className="text-bark/25">|</span>
          <span>{formatKHR(p.priceM)}</span>
        </p>

        <div className="mt-8 space-y-7">
          <fieldset>
            <legend className="opt-legend">{t.product.size}</legend>
            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              {(['M', 'L'] as Size[]).map((s) => {
                const price = s === 'M' ? p.priceM : p.priceL;
                return (
                  <label key={s} className="cursor-pointer">
                    <input type="radio" name="size" className="peer sr-only" checked={size === s} onChange={() => setSize(s)} />
                    <span className="opt-card">
                      <CupSizeIcon big={s === 'L'} />
                      <span className="mt-1 font-semibold">{s}</span>
                      <span className="text-[13px]">{formatUSD(price)}</span>
                      <span className="text-[12px] opacity-75">{formatKHR(price)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">{t.product.sugar}</legend>
            <div className="grid grid-cols-5 gap-2">
              {sugarLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input type="radio" name="sugar" className="peer sr-only" checked={sugar === lvl} onChange={() => setSugar(lvl)} />
                  <span className="opt-card">
                    <SugarIcon level={lvl} />
                    <span className="mt-1 text-[14px] font-semibold">{lvl}%</span>
                    <span className="text-[12px] leading-tight opacity-80">{t.product.sugarNames[lvl]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">{t.product.ice}</legend>
            <div className="grid grid-cols-4 gap-2">
              {iceLevels.map((lvl) => (
                <label key={lvl} className="cursor-pointer">
                  <input type="radio" name="ice" className="peer sr-only" checked={ice === lvl} onChange={() => setIce(lvl)} />
                  <span className="opt-card">
                    <IceIcon level={lvl} />
                    <span className="mt-1 text-[14px] font-semibold">{lvl}%</span>
                    <span className="text-[12px] leading-tight opacity-80">{t.product.iceNames[lvl]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="opt-legend">
              {t.product.toppings} <span className="font-normal text-bark/50">({t.product.optional})</span>
            </legend>
            <div className="divide-y divide-bark/10 rounded-2xl bg-white ring-1 ring-bark/[0.08]">
              {toppings.map((x) => (
                <label key={x.id} className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 px-4 py-3">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={picked.includes(x.id)}
                      onChange={() => toggle(x.id)}
                      className="h-5 w-5 rounded"
                      style={{ accentColor: cat.ink }}
                    />
                    <span>
                      {x.name[locale]} <span className="text-[13px] text-bark/55">({x.name[alt]})</span>
                    </span>
                  </span>
                  <span className="whitespace-nowrap text-[14px] text-bark/70">
                    +{formatUSD(x.price)} | {formatKHR(x.price)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4">
            <span className="opt-legend mb-0">{t.product.qty}</span>
            <div className="flex items-center rounded-full bg-white ring-1 ring-bark/15">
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

        <div className="mt-8 rounded-[22px] bg-forest p-5 text-cream">
          <p className="text-sm text-leaf">{t.product.yourOrder}</p>
          <pre className="mt-2 whitespace-pre-wrap font-body text-[15px] leading-relaxed text-cream/90">{summary}</pre>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-cream/15 pt-4">
            <span>{t.product.total}</span>
            <span className="text-right">
              <span className="font-display text-4xl font-semibold text-champagne">{formatUSD(total)}</span>
              <span className="ml-2 text-lg text-champagne/85">| {formatKHR(total)}</span>
            </span>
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
