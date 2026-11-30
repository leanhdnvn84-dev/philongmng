'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict';

const icons: Record<string, string> = {
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  menu: 'M7 3h10l-1.5 18h-7zM6 7h12',
  stores: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  contact: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  order: 'M6 7h12l-1.4 13a1 1 0 0 1-1 .9H8.4a1 1 0 0 1-1-.9zM5 7h14M12 7l2-4',
};

/** Phone navigation with a raised centre Order button, as in the mobile mockup. */
export default function BottomNav({ locale, t }: { locale: Locale; t: Dict }) {
  const rest = (usePathname() || '/').replace(/^\/(km|en)/, '') || '/';
  const side = (key: string, href: string, label: string, active: boolean) => (
    <li key={key}>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${active ? 'text-champagne' : 'text-cream/75'}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
          <path d={icons[key]} />
        </svg>
        {label}
      </Link>
    </li>
  );

  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 bg-forest pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5 items-end">
        {side('home', `/${locale}/`, t.nav.home, rest === '/')}
        {side('menu', `/${locale}/menu/`, t.nav.menu, rest === '/menu/')}
        <li className="flex justify-center">
          <Link
            href={`/${locale}/menu/`}
            className="-mt-7 mb-1.5 flex h-[66px] w-[66px] flex-col items-center justify-center rounded-full bg-[#8F6C25] text-[11px] font-semibold text-white shadow-lg ring-4 ring-cream"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
              <path d={icons.order} />
            </svg>
            {t.nav2.order}
          </Link>
        </li>
        {side('stores', `/${locale}/stores/`, t.nav.stores, rest.startsWith('/stores'))}
        {side('contact', `/${locale}/contact/`, t.nav.contact, rest.startsWith('/contact'))}
      </ul>
    </nav>
  );
}
