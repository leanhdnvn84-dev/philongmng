import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/config';
import { products } from '@/data/menu';
import { site } from '@/data/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', 'menu/', 'our-story/', 'stores/', 'contact/', ...products.map((p) => `menu/${p.slug}/`)];
  return locales.flatMap((l) =>
    pages.map((path) => ({
      url: `${site.baseUrl}/${l}/${path}`,
      changeFrequency: path.startsWith('menu/') ? 'monthly' : 'weekly',
      priority: path === '' ? 1 : path === 'menu/' ? 0.9 : 0.6,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site.baseUrl}/${x}/${path}`])) },
    })),
  );
}
