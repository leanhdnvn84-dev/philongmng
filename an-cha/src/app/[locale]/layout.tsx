import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomNav from '@/components/BottomNav';
import FloatingContact from '@/components/FloatingContact';
import Splash from '@/components/Splash';
import { alternatesFor, isLocale, localeMeta, locales } from '@/i18n/config';
import { getDict } from '@/i18n/dict';
import { site } from '@/data/site';

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export const viewport: Viewport = { themeColor: '#263E35', width: 'device-width', initialScale: 1 };

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const t = getDict(params.locale);
  return {
    title: { default: `An cha 安茶 — ${t.brandLine}`, template: `%s — An cha 安茶` },
    description: t.slogan,
    metadataBase: new URL(site.baseUrl),
    alternates: alternatesFor(params.locale),
    openGraph: {
      type: 'website',
      siteName: 'An cha 安茶',
      title: `An cha 安茶 — ${t.brandLine}`,
      description: t.slogan,
      locale: params.locale === 'km' ? 'km_KH' : 'en_US',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'An cha 安茶 — Healthy Milk Tea' }],
    },
    twitter: { card: 'summary_large_image', images: ['/og-image.jpg'] },
    icons: { icon: '/brand/favicon-32.png', apple: '/brand/apple-touch-icon.png' },
    // keep the demo out of search engines until data is confirmed
    robots: site.demoNotice ? { index: false, follow: false } : undefined,
  };
}

export default function LocaleLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const t = getDict(locale);

  return (
    <html lang={localeMeta[locale].htmlLang} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=Noto+Sans+Khmer:wght@400;600&family=Noto+Serif+Khmer:wght@500;600&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600&text=%E5%AE%89%E8%8C%B6&display=swap"
        />
      </head>
      <body>
        <Splash />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-cream">
          Skip to content
        </a>
        {site.demoNotice ? (
          <div className="bg-champagne/40 px-4 py-2 text-center text-[13px] text-bark">{t.demo}</div>
        ) : null}
        <Header locale={locale} t={t} />
        <main id="main">{children}</main>
        <Footer locale={locale} t={t} />
        <BottomNav locale={locale} t={t} />
        <FloatingContact t={t} />
        {site.analyticsToken ? (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: site.analyticsToken })}
          />
        ) : null}
      </body>
    </html>
  );
}
