'use client';

import { useMemo, useState } from 'react';
import {
  drinkPhoto,
  formatKHR,
  formatUSD,
  getCategory,
  iceLevels,
  sugarLevels,
  toppingPhoto,
  toppings,
  type Product,
} from '@/data/menu';
import { site } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

/** total = (drink price + toppings) × quantity */
export function lineTotal(p: Product, toppingIds: string[], qty: number) {
  const base = p.price;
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


export default function Customizer({ p, locale, t }: { p: Product; locale: Locale; t: Dict }) {
  const [sugar, setSugar] = useState<number>(30);
  const [ice, setIce] = useState<number>(50);
  const [picked, setPicked] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const cat = getCategory(p.category);

  const total = lineTotal(p, picked, qty);

  const summary = useMemo(() => {
    const tops = toppings.filter((x) => picked.includes(x.id)).map((x) => x.name[locale]);
    return [
      `${t.product.orderLine}: ${p.no ? `#${p.no} ` : ''}${p.name[locale]}`,
      `${t.product.sugar}: ${sugar}% · ${t.product.ice}: ${t.product.iceNames[ice]}`,
      tops.length ? `${t.product.toppings}: ${tops.join(', ')}` : '',
      `${t.product.qty}: ${qty} · ${t.product.total}: ${formatUSD(total)} | ${formatKHR(total)}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [p, locale, t, sugar, ice, picked, qty, total]);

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
        <div className="flex justify-center rounded-[28px] p-4 md:p-6" style={{ background: cat.tint }}>
          <img
            src={drinkPhoto(p)}
            alt={p.name.en}
            width={240}
            height={320}
            className="aspect-[3/4] w-[min(52vw,230px)] rounded-2xl object-cover shadow-[0_12px_30px_rgba(53,39,31,0.15)]"
          />
        </div>
      </div>

      <div>
        <h1 className="font-display text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.1] text-forest">{p.name[locale]}</h1>
        <p className="mt-2 text-[16px]" style={{ color: cat.ink }}>
          {p.no ? `#${p.no} · ` : ''}
          {cat.name[locale]}
        </p>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold" style={{ color: cat.ink }}>
          <span>{formatUSD(p.price)}</span>
          <span aria-hidden className="text-bark/25">|</span>
          <span>{formatKHR(p.price)}</span>
        </p>

        <div className="mt-8 space-y-7">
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
                    <img src={toppingPhoto(x)} alt="" width={160} height={160} loading="lazy" className="h-10 w-10 rounded-lg object-cover" />
                    <span>{x.name[locale]}</span>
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
