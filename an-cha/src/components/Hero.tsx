import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';
import { site } from '@/data/site';

const ALT = 'Taiwan Milk Tea, Brown Sugar Fresh Milk with Japanese Matcha Foam and An Cha Herbal Tea';
/** warm tone sampled from the promo photo, so the text area continues the picture */
const TAN = '#D3B092';

/**
 * Full-width home banner built from An cha's own promo photo: on large
 * screens the photo fills the whole width (its left edge was extended into
 * a matching backdrop) with the copy on the left; on phones the cups sit on
 * top and the copy continues below on the same tone.
 */
export default function Hero({ locale, t }: { locale: Locale; t: Dict }) {
  const copy = (
    <>
      <p className="font-display text-lg text-bark md:text-xl">{t.look.brandFull}</p>
      <h1 className="hero-title mt-2 whitespace-pre-line font-display text-[clamp(2.8rem,6.4vw,5.8rem)] font-semibold italic text-forest">
        {t.look.heroTitle}
      </h1>
      <p className="mt-4 max-w-[34ch] text-lg text-bark">{t.slogan}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={`/${locale}/menu/`} className="btn-gold">
          {t.look.orderNow}
        </Link>
        <a href={site.phoneHref} className="btn-ghost border-forest/50 bg-white/30 backdrop-blur-sm">
          {t.hero.call}
        </a>
      </div>
    </>
  );

  return (
    <section className="relative overflow-hidden" style={{ background: TAN }}>
      {/* large screens: one full-width picture */}
      <div className="relative hidden min-h-[clamp(540px,43vw,760px)] lg:block">
        <img
          src="/photos/banner-1600.webp"
          srcSet="/photos/banner-1100.webp 1100w, /photos/banner-1600.webp 1600w, /photos/banner-2560.webp 2560w"
          sizes="100vw"
          width={2560}
          height={1100}
          alt={ALT}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        {/* soft light behind the copy */}
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-[55%]"
          style={{ background: 'radial-gradient(70% 60% at 30% 50%, rgba(255,246,232,0.55), transparent 70%)' }}
        />
        <div className="relative mx-auto flex min-h-[inherit] max-w-6xl items-center px-6">
          <div className="max-w-[520px] py-16">{copy}</div>
        </div>
      </div>

      {/* phones and tablets: cups on top, copy below on the same tone */}
      <div className="lg:hidden">
        <div className="relative">
          <img
            src="/photos/banner-m-700.webp"
            srcSet="/photos/banner-m-700.webp 700w, /photos/banner-m-1100.webp 1100w"
            sizes="100vw"
            width={1100}
            height={880}
            alt={ALT}
            fetchPriority="high"
            className="aspect-[5/4] w-full object-cover sm:aspect-[16/9]"
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: `linear-gradient(to bottom, transparent, ${TAN})` }} />
        </div>
        <div className="px-4 pb-12 pt-2 sm:px-8">{copy}</div>
      </div>
    </section>
  );
}
