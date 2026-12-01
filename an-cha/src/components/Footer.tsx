import Link from 'next/link';
import LogoFull from './LogoFull';
import { site, stores } from '@/data/site';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

const socialIcon: Record<string, string> = {
  facebook: 'M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8a0 0 0 0 1 0 0z',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01',
  tiktok: 'M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 4.5',
  telegram: 'M21 4L3 11l6 2 2 6 3-4 5 4z',
  messenger: 'M12 3C7 3 3 6.7 3 11.4c0 2.6 1.2 4.9 3.2 6.4V21l3-1.6c.9.2 1.8.4 2.8.4 5 0 9-3.7 9-8.4S17 3 12 3zm-4 10 3-3.2 2.2 2.2L16 10l-3 3.2-2.2-2.2z',
};

export default function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const socials = Object.entries(site.social).filter(([, url]) => url);
  const head = 'mb-3 font-display text-xl font-semibold text-champagne';
  return (
    <footer className="mt-20 bg-forest pb-28 pt-12 text-cream/85 md:pb-8">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:grid-cols-2 md:grid-cols-[1.3fr_0.8fr_1.4fr_0.8fr] md:px-6">
        <div>
          <span className="inline-block rounded-2xl bg-white p-3 shadow-lg">
            <LogoFull className="h-auto w-52" sizes="208px" lazy />
          </span>
          <p className="mt-3 font-display text-2xl italic text-cream">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.links} className="text-[15px]">
          <p className={head}>{t.footer.links}</p>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-champagne" href={`/${locale}/`}>{t.nav.home}</Link></li>
            <li><Link className="hover:text-champagne" href={`/${locale}/menu/`}>{t.nav.menu}</Link></li>
            <li><Link className="hover:text-champagne" href={`/${locale}/our-story/`}>{t.nav.story}</Link></li>
            <li><Link className="hover:text-champagne" href={`/${locale}/stores/`}>{t.nav.stores}</Link></li>
            <li><Link className="hover:text-champagne" href={`/${locale}/contact/`}>{t.nav.contact}</Link></li>
          </ul>
        </nav>
        <div className="text-[15px]">
          <p className={head}>{t.footer.contact}</p>
          <ul className="space-y-2">
            <li>{stores[0].address}</li>
            <li><a className="hover:text-champagne" href={site.phoneHref}>{site.phone}</a></li>
            <li><a className="break-all hover:text-champagne" href={`mailto:${site.email}`}>{site.email}</a></li>
          </ul>
        </div>
        {socials.length ? (
          <div>
            <p className={head}>{t.footer.follow}</p>
            <ul className="flex gap-3">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className="grid h-11 w-11 place-items-center rounded-full bg-cream/10 text-cream transition hover:bg-champagne hover:text-forest"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={socialIcon[name] ?? socialIcon.telegram} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <p className="mx-auto mt-10 max-w-6xl border-t border-cream/10 px-4 pt-6 text-center text-sm text-cream/60 md:px-6">
        © {new Date().getFullYear()} {t.footer.rights}
      </p>
    </footer>
  );
}
