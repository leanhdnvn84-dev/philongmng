import type { Metadata } from 'next';
import { site, stores } from '@/data/site';
import { getDict } from '@/i18n/dict';
import { alternatesFor, type Locale } from '@/i18n/config';

export const generateMetadata = ({ params }: { params: { locale: Locale } }): Metadata => ({
  title: getDict(params.locale).contact.title,
  alternates: alternatesFor(params.locale, 'contact/'),
});

export default function ContactPage({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  const rows = [
    { label: t.contact.phone, value: site.phone, href: site.phoneHref },
    { label: t.contact.email, value: site.email, href: `mailto:${site.email}` },
    { label: t.contact.address, value: stores[0].address },
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 md:px-6">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.2rem)] font-semibold leading-none text-forest">{t.contact.title}</h1>
      <p className="mt-4 text-lg text-bark/75">{t.contact.lead}</p>
      <dl className="mt-10 divide-y divide-bark/10 border-y border-bark/10">
        {rows.map((r) => (
          <div key={r.label} className="grid gap-1 py-5 sm:grid-cols-[160px_1fr]">
            <dt className="text-bark/70">{r.label}</dt>
            <dd className="break-words text-lg text-forest">
              {r.href ? <a className="underline decoration-gold/50 underline-offset-4 hover:text-gold" href={r.href}>{r.value}</a> : r.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
