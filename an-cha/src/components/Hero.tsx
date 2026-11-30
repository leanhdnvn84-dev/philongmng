import Link from 'next/link';
import Leaves, { leftCluster } from './Leaves';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';
import { site } from '@/data/site';

/** Home banner built around An cha's own promo photo. */
export default function Hero({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <section className="hero-bg relative overflow-hidden">
      <Leaves items={leftCluster} className="pointer-events-none absolute -left-10 top-0 hidden h-[110%] w-64 opacity-70 md:block" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-12 pt-6 md:grid-cols-[1fr_1fr] md:gap-10 md:px-6 md:pb-16 md:pt-10">
        <div className="order-2 text-center md:order-1 md:text-left">
          <p className="font-display text-lg text-bark/80 md:text-xl">{t.look.brandFull}</p>
          <h1 className="hero-title mt-2 whitespace-pre-line font-display text-[clamp(2.8rem,7vw,5.4rem)] font-semibold italic text-forest">
            {t.look.heroTitle}
          </h1>
          <p className="mx-auto mt-4 max-w-[34ch] text-lg text-bark/80 md:mx-0">{t.slogan}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href={`/${locale}/menu/`} className="btn-gold">
              {t.look.orderNow}
            </Link>
            <a href={site.phoneHref} className="btn-ghost">
              {t.hero.call}
            </a>
          </div>
        </div>
        <div className="order-1 md:order-2">
          <img
            src="/photos/hero-poster-1000.webp"
            srcSet="/photos/hero-poster-640.webp 640w, /photos/hero-poster-1000.webp 1000w, /photos/hero-poster-1400.webp 1400w"
            sizes="(min-width: 768px) 520px, 92vw"
            width={1400}
            height={1750}
            alt="Taiwan Milk Tea, Brown Sugar Fresh Milk with Japanese Matcha Foam and An Cha Herbal Tea"
            className="mx-auto w-full max-w-[min(72vw,300px)] rounded-[24px] md:max-w-[520px] md:rounded-[28px] shadow-[0_20px_50px_rgba(53,39,31,0.18)]"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
