import { site } from '@/data/site';
import type { Dict } from '@/i18n/dict';

/** Desktop-only quick contact buttons (phones already have the bottom bar). */
export default function FloatingContact({ t }: { t: Dict }) {
  return (
    <div className="fixed bottom-6 right-5 z-40 hidden flex-col items-end gap-2.5 md:flex">
      {site.social.messenger ? (
        <a
          href={site.social.messenger}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.menu.messenger}
          className="grid h-12 w-12 place-items-center rounded-full bg-[#0A7CFF] text-white shadow-lg transition hover:scale-105"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.15.26.35.27.57l.05 1.78a.8.8 0 0 0 1.12.71l1.99-.88a.8.8 0 0 1 .53-.04c.91.25 1.88.39 2.9.39 5.64 0 10-4.13 10-9.7S17.64 2 12 2zm6 7.46-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z" />
          </svg>
        </a>
      ) : null}
      <a
        href={site.phoneHref}
        className="flex h-12 items-center gap-2 rounded-full bg-forest pl-3.5 pr-5 text-[15px] font-semibold text-cream shadow-lg transition hover:scale-[1.03]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />
        </svg>
        {site.phone}
      </a>
    </div>
  );
}
