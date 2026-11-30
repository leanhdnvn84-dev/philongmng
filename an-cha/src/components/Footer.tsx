import Link from 'next/link';
import Logo from './Logo';
import { site, stores } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const socials = Object.entries(site.social).filter(([, url]) => url);
  return (
    <footer className="mt-24 bg-forest pb-28 pt-14 text-cream/85 md:pb-14">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-[1.3fr_1fr_1fr] md:px-6">
        <div>
          <Logo line={t.brandLine} light />
          <p className="mt-5 font-display text-2xl italic text-champagne">{t.footer.tagline}</p>
        </div>
        <div className="space-y-2 text-[15px]">
          <p>{stores[0].address}</p>
          <p>
            <a className="hover:text-champagne" href={site.phoneHref}>{site.phone}</a>
          </p>
          <p>
            <a className="break-all hover:text-champagne" href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
        <nav className="flex flex-col gap-2 text-[15px]" aria-label="Footer">
          <Link className="hover:text-champagne" href={`/${locale}/menu/`}>{t.nav.menu}</Link>
          <Link className="hover:text-champagne" href={`/${locale}/our-story/`}>{t.nav.story}</Link>
          <Link className="hover:text-champagne" href={`/${locale}/stores/`}>{t.nav.stores}</Link>
          <Link className="hover:text-champagne" href={`/${locale}/contact/`}>{t.nav.contact}</Link>
          {socials.map(([name, url]) => (
            <a key={name} className="capitalize hover:text-champagne" href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-12 max-w-6xl px-4 text-sm text-cream/50 md:px-6">
        © {new Date().getFullYear()} {t.footer.rights}
      </p>
    </footer>
  );
}
