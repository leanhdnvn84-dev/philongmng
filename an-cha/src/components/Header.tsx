'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Logo from './Logo';
import { locales, localeMeta, type Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

export default function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const pathname = usePathname() || `/${locale}/`;
  const [open, setOpen] = useState(false);
  const rest = pathname.replace(/^\/(km|en)/, '') || '/';

  const links = [
    { href: `/${locale}/`, label: t.nav.home, match: (p: string) => p === '/' },
    { href: `/${locale}/menu/`, label: t.nav.menu, match: (p: string) => p.startsWith('/menu') },
    { href: `/${locale}/our-story/`, label: t.nav.story, match: (p: string) => p.startsWith('/our-story') },
    { href: `/${locale}/stores/`, label: t.nav.stores, match: (p: string) => p.startsWith('/stores') },
    { href: `/${locale}/contact/`, label: t.nav.contact, match: (p: string) => p.startsWith('/contact') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-bark/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href={`/${locale}/`} aria-label="An cha" onClick={() => setOpen(false)}>
          <Logo line={t.brandLine} />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {links.map((l) => {
            const active = l.match(rest);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`py-2 text-[15px] transition-colors hover:text-gold ${
                  active ? 'text-forest underline decoration-gold decoration-2 underline-offset-[10px]' : 'text-bark/80'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-full border border-bark/15 p-0.5 text-[13px] sm:flex" role="group" aria-label="Language">
            {locales.map((l) => (
              <Link
                key={l}
                href={`/${l}${rest === '/' ? '/' : rest}`}
                hrefLang={localeMeta[l].htmlLang}
                aria-current={l === locale ? 'true' : undefined}
                className={`rounded-full px-2.5 py-1 ${l === locale ? 'bg-forest text-cream' : 'text-bark/70 hover:text-forest'}`}
              >
                {localeMeta[l].label}
              </Link>
            ))}
          </div>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full text-forest md:hidden"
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
        <div id="mobile-nav" className="border-t border-bark/10 bg-cream px-4 pb-5 md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-bark/10 py-3.5 text-lg text-forest"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex gap-2 text-sm">
            {locales.map((l) => (
              <Link
                key={l}
                href={`/${l}${rest === '/' ? '/' : rest}`}
                onClick={() => setOpen(false)}
                className={`rounded-full border px-4 py-2 ${l === locale ? 'border-forest bg-forest text-cream' : 'border-bark/20 text-bark'}`}
              >
                {localeMeta[l].label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
