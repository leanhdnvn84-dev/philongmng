'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Logo from './Logo';
import { locales, localeMeta, type Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';
import { site } from '@/data/site';

const Pin = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
const Phone = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />
  </svg>
);

export default function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const pathname = usePathname() || `/${locale}/`;
  const [open, setOpen] = useState(false);
  const rest = pathname.replace(/^\/(km|en)/, '') || '/';
  const langHref = (l: Locale) => `/${l}${rest === '/' ? '/' : rest}`;

  const links = [
    { href: `/${locale}/`, label: t.nav.home, active: rest === '/' },
    { href: `/${locale}/our-story/`, label: t.nav.story, active: rest.startsWith('/our-story') },
    { href: `/${locale}/menu/`, label: t.nav.menu, active: rest.startsWith('/menu') },
    { href: `/${locale}/stores/`, label: t.nav.stores, active: rest.startsWith('/stores') },
    { href: `/${locale}/contact/`, label: t.nav.contact, active: rest.startsWith('/contact') },
  ];

  const LangSwitch = ({ dark = false }: { dark?: boolean }) => (
    <span className="flex items-center gap-1 text-[13px]" role="group" aria-label="Language">
      {locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 ? <span className={dark ? 'px-1 text-cream/40' : 'px-1 text-bark/30'}>|</span> : null}
          <Link
            href={langHref(l)}
            hrefLang={localeMeta[l].htmlLang}
            aria-current={l === locale ? 'true' : undefined}
            onClick={() => setOpen(false)}
            className={`px-1 py-1 ${l === locale ? (dark ? 'font-semibold text-champagne' : 'font-semibold text-forest') : dark ? 'text-cream/75 hover:text-cream' : 'text-bark/60'}`}
          >
            {localeMeta[l].label}
          </Link>
        </span>
      ))}
    </span>
  );

  return (
    <>
      <div className="hidden bg-forest text-cream/85 md:block">
        <div className="mx-auto flex h-10 max-w-6xl items-center justify-between px-6 text-[13px]">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5"><Pin /> {t.look.location}</span>
            <a href={site.phoneHref} className="flex items-center gap-1.5 hover:text-cream"><Phone /> {site.phone}</a>
          </div>
          <span className="hidden text-champagne lg:block">{t.slogan}</span>
          <LangSwitch dark />
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-bark/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-4 md:h-20 md:px-6">
          <Link href={`/${locale}/`} aria-label="An cha" onClick={() => setOpen(false)}>
            <Logo line={t.brandLine} />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.active ? 'page' : undefined}
                className={`py-2 text-[15px] transition-colors hover:text-gold ${
                  l.active ? 'text-forest underline decoration-gold decoration-2 underline-offset-[10px]' : 'text-bark/80'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link href={`/${locale}/menu/`} className="btn-gold hidden px-5 py-2.5 text-[15px] md:inline-flex">
              {t.look.orderNow}
            </Link>
            <span className="md:hidden"><LangSwitch /></span>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full text-forest lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label="Menu"
              onClick={() => setOpen((v) => !v)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {open ? (
          <div id="mobile-nav" className="border-t border-bark/10 bg-cream px-4 pb-5 lg:hidden">
            <nav className="flex flex-col" aria-label="Mobile">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-bark/10 py-3.5 text-lg text-forest">
                  {l.label}
                </Link>
              ))}
            </nav>
            <a href={site.phoneHref} className="mt-4 flex items-center gap-2 text-bark/80"><Phone /> {site.phone}</a>
          </div>
        ) : null}
      </header>
    </>
  );
}
