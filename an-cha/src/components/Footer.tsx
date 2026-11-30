import Link from 'next/link';
import Logo from './Logo';
import { site } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const socials = Object.entries(site.social).filter(([, url]) => url);
  return (
    <footer className="mt-20 bg-forest pb-28 pt-10 text-cream/85 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex items-center gap-6">
          <Logo line={t.brandLine} light />
          <span className="hidden h-12 w-px bg-cream/20 md:block" />
          <p className="font-display text-2xl italic text-cream">{t.footer.tagline}</p>
        </div>
        <div className="flex flex-col gap-2 text-[15px] md:flex-row md:gap-8">
          <span>{t.look.location}</span>
          <a className="hover:text-champagne" href={site.phoneHref}>{site.phone}</a>
          {socials.map(([name, url]) => (
            <a key={name} className="capitalize hover:text-champagne" href={url} target="_blank" rel="noopener noreferrer">{name}</a>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-8 flex max-w-6xl flex-wrap gap-x-6 gap-y-2 border-t border-cream/10 px-4 pt-6 text-sm text-cream/60 md:px-6">
        <Link className="hover:text-cream" href={`/${locale}/menu/`}>{t.nav.menu}</Link>
        <Link className="hover:text-cream" href={`/${locale}/our-story/`}>{t.nav.story}</Link>
        <Link className="hover:text-cream" href={`/${locale}/stores/`}>{t.nav.stores}</Link>
        <Link className="hover:text-cream" href={`/${locale}/contact/`}>{t.nav.contact}</Link>
        <span className="ml-auto">© {new Date().getFullYear()} {t.footer.rights}</span>
      </div>
    </footer>
  );
}
