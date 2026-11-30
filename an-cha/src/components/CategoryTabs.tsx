'use client';

import { categories } from '@/data/menu';
import type { Locale } from '@/i18n/config';

type Tab = { id: string; label: string; color: string; ink: string };

/** Pill tabs; each category carries its own colour dot and fills with its ink colour when selected. */
export default function CategoryTabs({
  locale,
  first,
  value,
  onChange,
  label,
}: {
  locale: Locale;
  first: { id: string; label: string };
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  const tabs: Tab[] = [
    { ...first, color: '#263E35', ink: '#263E35' },
    ...categories.map((c) => ({ id: c.id, label: c.name[locale], color: c.color, ink: c.ink })),
  ];
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1">
      <div className="mx-auto flex w-max gap-2" role="tablist" aria-label={label}>
        {tabs.map((x) => {
          const on = value === x.id;
          return (
            <button
              key={x.id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(x.id)}
              className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[14px] transition-colors"
              style={on ? { background: x.ink, borderColor: x.ink, color: '#fff' } : { background: '#fff', borderColor: 'rgba(53,39,31,0.14)', color: '#35271F' }}
            >
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: on ? '#fff' : x.color }} />
              {x.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
