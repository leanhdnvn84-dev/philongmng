'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

const icons = {
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  menu: 'M7 3h10l-1.5 18h-7zM6 7h12',
  stores: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  contact: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
};

/** Thumb-reachable navigation on phones. */
export default function BottomNav({ locale, t }: { locale: Locale; t: Dict }) {
  const rest = (usePathname() || '/').replace(/^\/(km|en)/, '') || '/';
  const items = [
    { key: 'home', href: `/${locale}/`, label: t.nav.home, active: rest === '/' },
    { key: 'menu', href: `/${locale}/menu/`, label: t.nav.menu, active: rest.startsWith('/menu') },
    { key: 'stores', href: `/${locale}/stores/`, label: t.nav.stores, active: rest.startsWith('/stores') },
    { key: 'contact', href: `/${locale}/contact/`, label: t.nav.contact, active: rest.startsWith('/contact') },
  ] as const;

  return (
    <nav
      aria-label="Quick"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bark/10 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map((i) => (
          <li key={i.key}>
            <Link
              href={i.href}
              aria-current={i.active ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[12px] ${i.active ? 'text-forest' : 'text-bark/60'}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
                <path d={icons[i.key]} />
              </svg>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
