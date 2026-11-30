/**
 * Business facts. Every value marked `verified: false` came from the proposal
 * document / Facebook screenshots and must be confirmed by the brand owner
 * before launch. Set `demoNotice` to false once menu + prices are confirmed.
 */
export const site = {
  demoNotice: false,
  /** live address used for sitemap and structured data; switch to the own domain once DNS is on Cloudflare */
  baseUrl: 'https://an-cha.leanhdnvn84.workers.dev',
  domain: 'anchataiwanmilktea.com',
  phone: '+855 61 619 088',
  phoneHref: 'tel:+85561619088',
  email: 'weiweiwu6868@gmail.com',
  /** Riel shown next to USD. Rate and rounding are placeholders: confirm with the shop. */
  currency: { khrPerUsd: 4100, khrRoundTo: 100 },
  // Leave empty to hide the button. Fill in with the brand's real links.
  social: {
    facebook: 'https://www.facebook.com/AnchaPhnompenh/',
    telegram: '',
    instagram: '',
    tiktok: '',
  },
};

export type Store = {
  id: string;
  name: string;
  address: string;
  mapQuery: string;
  phone: string;
  phoneHref: string;
  hours: string;
  verified: { address: boolean; hours: boolean };
};

export const stores: Store[] = [
  {
    id: 'toul-tompoung',
    name: 'An cha Toul Tompoung',
    address:
      'Land No.229, St.155, Sangkat Toul Tompoung 1, Khan Chamkarmorn, Phnom Penh, Cambodia',
    mapQuery: 'St. 155, Toul Tompoung 1, Chamkarmorn, Phnom Penh',
    phone: '+855 61 619 088',
    phoneHref: 'tel:+85561619088',
    hours: '08:00 – 22:00',
    verified: { address: true, hours: true },
  },
];
