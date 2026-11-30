import type { Store } from '@/data/site';
import type { Dict } from '@/i18n/dict';

export const directionsUrl = (s: Store) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`;

export default function StoreCard({ store, t, withMap = false }: { store: Store; t: Dict; withMap?: boolean }) {
  return (
    <article className="overflow-hidden rounded-[22px] bg-white/70 ring-1 ring-bark/[0.07]">
      {withMap ? (
        <iframe
          title={store.name}
          src={`https://www.google.com/maps?q=${encodeURIComponent(store.mapQuery)}&output=embed`}
          className="h-64 w-full border-0 md:h-80"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : null}
      <div className="p-6">
        <h3 className="font-display text-2xl font-semibold text-forest">{store.name}</h3>
        <p className="mt-2 text-bark/80">{store.address}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
          <dt className="text-bark/60">{t.stores.hours}</dt>
          <dd>
            {store.hours}
            {!store.verified.hours ? <span className="ml-2 text-sm text-gold">({t.stores.unconfirmed})</span> : null}
          </dd>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={directionsUrl(store)} target="_blank" rel="noopener noreferrer" className="btn-primary">
            {t.stores.directions}
          </a>
          <a href={store.phoneHref} className="btn-ghost">
            {t.stores.call} {store.phone}
          </a>
        </div>
      </div>
    </article>
  );
}
