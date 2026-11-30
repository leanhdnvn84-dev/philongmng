import type { Locale } from '@/i18n/config';
import { site } from './site';

/**
 * DEMO MENU — names, descriptions and prices are placeholders taken from the
 * design mockups. Replace with the brand's confirmed menu before launch.
 * Khmer and Chinese names need review by a native speaker.
 */
export type L10n = Record<Locale, string>;

export type CupLook = {
  /** main drink colour */
  liquid: string;
  /** streaks on the cup wall (brown sugar syrup, matcha, taro) */
  streak?: string;
  /** topping layer on top (foam, cream) */
  top?: string;
  pearls?: boolean;
  /** coloured cubes floating on top (taro, mango…) */
  cubes?: string;
};

/** color = vivid accent (icons, fills); tint = soft background; ink = readable text on tint */
export type Category = { id: string; name: L10n; color: string; tint: string; ink: string };

export type Product = {
  slug: string;
  category: string;
  name: L10n;
  short: L10n;
  priceM: number;
  priceL: number;
  bestSeller?: boolean;
  isNew?: boolean;
  look: CupLook;
};

export const categories: Category[] = [
  { id: 'brown-sugar', name: { km: 'ស្ករត្នោត', en: 'Brown sugar' }, color: '#D9822B', tint: '#FFE8CC', ink: '#7A3E0C' },
  { id: 'milk-tea', name: { km: 'តែទឹកដោះគោ', en: 'Milk tea' }, color: '#E0457B', tint: '#FFE0EA', ink: '#8C1D47' },
  { id: 'matcha', name: { km: 'ម៉ាចា', en: 'Matcha' }, color: '#5BAA2F', tint: '#E3F5D3', ink: '#2F6614' },
  { id: 'sweet-potato', name: { km: 'ដំឡូងជ្វា', en: 'Sweet potato' }, color: '#8B55D6', tint: '#EFE2FF', ink: '#4F2394' },
  { id: 'fruit-tea', name: { km: 'តែផ្លែឈើ', en: 'Fruit tea' }, color: '#F5A300', tint: '#FFF1C2', ink: '#7A4E00' },
];

export const products: Product[] = [
  {
    slug: 'brown-sugar-fresh-milk',
    category: 'brown-sugar',
    name: { km: 'ទឹកដោះគោស្រស់ស្ករត្នោត', en: 'Brown sugar fresh milk' },
    short: {
      km: 'ទឹកដោះគោស្រស់ ស៊ីរ៉ូស្ករត្នោត និងគុជខ្មៅ។',
      en: 'Fresh milk, brown sugar syrup and black pearls. No tea.',
    },
    priceM: 2.5,
    priceL: 3.0,
    bestSeller: true,
    look: { liquid: '#F3E9DA', streak: '#7A4A1E', pearls: true },
  },
  {
    slug: 'brown-sugar-milk-tea',
    category: 'brown-sugar',
    name: { km: 'តែទឹកដោះគោស្ករត្នោត', en: 'Brown sugar milk tea' },
    short: {
      km: 'តែខ្មៅតៃវ៉ាន់ ទឹកដោះគោ និងស៊ីរ៉ូស្ករត្នោត។',
      en: 'Taiwanese black tea with milk and brown sugar syrup.',
    },
    priceM: 2.9,
    priceL: 3.4,
    bestSeller: true,
    look: { liquid: '#D9B98F', streak: '#6B3D16', pearls: true },
  },
  {
    slug: 'brown-sugar-egg-cream',
    category: 'brown-sugar',
    name: { km: 'ស្ករត្នោតក្រែមស៊ុត', en: 'Brown sugar with egg cream' },
    short: {
      km: 'ស្ករត្នោត ទឹកដោះគោ គ្របដោយក្រែមស៊ុត។',
      en: 'Brown sugar milk topped with a layer of egg cream.',
    },
    priceM: 3.3,
    priceL: 3.8,
    look: { liquid: '#E8D3B3', streak: '#6B3D16', top: '#F2D58A', pearls: true },
  },
  {
    slug: 'classic-milk-tea',
    category: 'milk-tea',
    name: { km: 'តែទឹកដោះគោបុរាណ', en: 'Classic milk tea' },
    short: {
      km: 'តែខ្មៅតៃវ៉ាន់ និងទឹកដោះគោ។',
      en: 'Taiwanese black tea and milk, the everyday cup.',
    },
    priceM: 2.2,
    priceL: 2.7,
    look: { liquid: '#C9A27A' },
  },
  {
    slug: 'oolong-milk-tea',
    category: 'milk-tea',
    name: { km: 'តែទឹកដោះគោអ៊ូឡុង', en: 'Roasted oolong milk tea' },
    short: {
      km: 'តែអ៊ូឡុងដុត ក្លិនក្រអូបស្រាល ជាមួយទឹកដោះគោ។',
      en: 'Roasted oolong with a toasty finish, mixed with milk.',
    },
    priceM: 2.6,
    priceL: 3.1,
    isNew: true,
    look: { liquid: '#B88E63', top: '#F5EBDD' },
  },
  {
    slug: 'matcha-foam',
    category: 'matcha',
    name: { km: 'ម៉ាចាពពុះក្រែម', en: 'Matcha cream foam' },
    short: {
      km: 'ម៉ាចា ទឹកដោះគោ និងពពុះក្រែមលើ។',
      en: 'Matcha and milk under a salted cream foam.',
    },
    priceM: 3.2,
    priceL: 3.7,
    bestSeller: true,
    look: { liquid: '#EEF0DE', streak: '#7E9B3E', top: '#9DB55A' },
  },
  {
    slug: 'matcha-latte',
    category: 'matcha',
    name: { km: 'ម៉ាចាឡាតេ', en: 'Matcha latte' },
    short: {
      km: 'ម៉ាចា និងទឹកដោះគោស្រស់។',
      en: 'Matcha whisked into fresh milk.',
    },
    priceM: 2.9,
    priceL: 3.4,
    look: { liquid: '#B9C98A', streak: '#6E8C34' },
  },
  {
    slug: 'sweet-potato-milk-tea',
    category: 'sweet-potato',
    name: { km: 'តែទឹកដោះគោដំឡូងជ្វា', en: 'Purple sweet potato milk' },
    short: {
      km: 'ដំឡូងជ្វាពណ៌ស្វាយកិន និងទឹកដោះគោស្រស់។',
      en: 'Mashed purple sweet potato in fresh milk.',
    },
    priceM: 3.2,
    priceL: 3.7,
    bestSeller: true,
    look: { liquid: '#D9C2E6', streak: '#8A5AA8', cubes: '#9B6BBE' },
  },
  {
    slug: 'coconut-fresh-milk',
    category: 'sweet-potato',
    name: { km: 'ទឹកដោះគោស្រស់ដូង', en: 'Coconut fresh milk' },
    short: {
      km: 'ទឹកដូង និងទឹកដោះគោស្រស់។',
      en: 'Coconut and fresh milk, lightly sweet.',
    },
    priceM: 3.0,
    priceL: 3.5,
    look: { liquid: '#F6EFD9', cubes: '#F4D27A' },
  },
  {
    slug: 'lemon-green-tea',
    category: 'fruit-tea',
    name: { km: 'តែបៃតងក្រូចឆ្មា', en: 'Lemon green tea' },
    short: {
      km: 'តែបៃតង និងក្រូចឆ្មាស្រស់។',
      en: 'Jasmine green tea with fresh lemon.',
    },
    priceM: 2.3,
    priceL: 2.8,
    look: { liquid: '#E7D98A', cubes: '#F2E27A' },
  },
  {
    slug: 'passion-fruit-tea',
    category: 'fruit-tea',
    name: { km: 'តែផ្លែសាវម៉ាវ', en: 'Passion fruit tea' },
    short: {
      km: 'តែបៃតង និងផ្លែសាវម៉ាវ។',
      en: 'Green tea shaken with passion fruit.',
    },
    priceM: 2.5,
    priceL: 3.0,
    isNew: true,
    look: { liquid: '#F0C35A', pearls: false, cubes: '#C98A1A' },
  },
];

export const sugarLevels = [0, 30, 50, 70, 100] as const;
export const iceLevels = [0, 30, 50, 100] as const;

export type Topping = { id: string; name: L10n; price: number };
export const toppings: Topping[] = [
  { id: 'pearl', name: { km: 'គុជខ្មៅ', en: 'Black pearls' }, price: 0.3 },
  { id: 'jelly', name: { km: 'ចាហួយតែ', en: 'Tea jelly' }, price: 0.3 },
  { id: 'pudding', name: { km: 'ពុឌីង', en: 'Pudding' }, price: 0.3 },
  { id: 'cheese', name: { km: 'ក្រែមឈីស', en: 'Cream cheese foam' }, price: 0.4 },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const getCategory = (id: string) => categories.find((c) => c.id === id)!;
export const formatUSD = (n: number) => `$${n.toFixed(2)}`;
/** Riel rounded to the smallest note in circulation (100 riel by default). */
export const toKHR = (usd: number) => {
  const { khrPerUsd, khrRoundTo } = site.currency;
  return Math.round((usd * khrPerUsd) / khrRoundTo) * khrRoundTo;
};
export const formatKHR = (usd: number) => `${toKHR(usd).toLocaleString('en-US')} ៛`;
export const otherLocale = (l: Locale): Locale => (l === 'km' ? 'en' : 'km');
