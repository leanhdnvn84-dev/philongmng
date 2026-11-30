import type { Metadata } from 'next';
import { defaultLocale } from '@/i18n/config';

export const metadata: Metadata = { title: 'An cha 安茶' };

/** Static export cannot redirect on the server; Cloudflare `_redirects` handles it, this is the fallback. */
export default function Root() {
  const target = `/${defaultLocale}/`;
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <p style={{ padding: 24 }}>
        <a href={target}>An cha 安茶</a>
      </p>
    </>
  );
}
