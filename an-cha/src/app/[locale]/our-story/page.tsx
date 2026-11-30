import type { Metadata } from 'next';
import Link from 'next/link';
import LogoFull from '@/components/LogoFull';
import { drinkPhoto, getCategory, getProduct } from '@/data/menu';
import { getDict } from '@/i18n/dict';
import { alternatesFor, type Locale } from '@/i18n/config';

export const generateMetadata = ({ params }: { params: { locale: Locale } }): Metadata => ({
  title: getDict(params.locale).story.title,
  alternates: alternatesFor(params.locale, 'our-story/'),
});

const looks = ['taiwan-milk-tea', 'brown-sugar-pearl-fresh-milk', 'matcha-latte'];

export default function StoryPage({ params }: { params: { locale: Locale } }) {
  const { locale } = params;
  const t = getDict(locale);
  return (
    <div className="mx-auto max-w-4xl px-4 pt-14 md:px-6">
      <div className="mb-12 flex justify-center">
        <span className="rounded-[28px] bg-white p-6 shadow-[0_10px_30px_rgba(53,39,31,0.08)]">
          <LogoFull className="h-auto w-[min(70vw,300px)]" />
        </span>
      </div>
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.2rem)] font-semibold leading-none text-forest">{t.story.title}</h1>
      <p className="mt-5 font-display text-[clamp(1.4rem,3vw,2rem)] italic text-gold">{t.story.lead}</p>

      <div className="mt-14 space-y-16">
        {t.story.blocks.map((b, i) => {
          const p = getProduct(looks[i])!;
          return (
            <section key={b.t} className={`flex flex-col items-center gap-8 md:flex-row ${i % 2 ? 'md:flex-row-reverse' : ''}`}>
              <div className="flex w-40 shrink-0 justify-center rounded-[28px] px-5 pt-5 md:w-56" style={{ background: getCategory(p.category).tint }}>
                <img src={drinkPhoto(p)} alt={p.name.en} width={360} height={480} loading="lazy" className="aspect-[3/4] w-full object-contain drop-shadow-[0_12px_14px_rgba(53,39,31,0.2)]" />
              </div>
              <div>
                <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-tight text-forest">{b.t}</h2>
                <p className="mt-3 max-w-[54ch] text-[17px] text-bark/80">{b.d}</p>
              </div>
            </section>
          );
        })}
      </div>

      <Link href={`/${locale}/menu/`} className="btn-primary mt-16">{t.hero.cta}</Link>
    </div>
  );
}
