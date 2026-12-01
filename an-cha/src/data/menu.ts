import type { Locale } from '@/i18n/config';
import { site } from './site';

/**
 * REAL MENU from An cha's printed menu (Summer drinks + topping board).
 * One price per drink (no M/L sizes on the printed menu).
 * Drink and topping names stay in English, as on the shop's own menu;
 * category names are translated (Khmer needs native review).
 */
export type L10n = Record<Locale, string>;

export type CupLook = {
  liquid: string;
  streak?: string;
  top?: string;
  pearls?: boolean;
  cubes?: string;
};

/** color = vivid accent; tint = soft background; ink = readable text on tint */
export type Category = { id: string; name: L10n; color: string; tint: string; ink: string };

export type Product = {
  slug: string;
  /** number on the printed menu (none for the unnumbered summer specials) */
  no?: number;
  category: string;
  name: L10n;
  price: number;
  /** shown on An cha's own promo poster */
  featured?: boolean;
  isNew?: boolean;
  look: CupLook;
};

export const categories: Category[] = [
  { id: 'milk-tea', name: { km: 'តែទឹកដោះគោ', en: 'Milk tea' }, color: '#FF5C8A', tint: '#FFE3EC', ink: '#A3164A' },
  { id: 'macchiato', name: { km: 'ម៉ាគីយ៉ាតូ', en: 'Macchiato' }, color: '#2EC4B6', tint: '#DDF7F4', ink: '#0E6B63' },
  { id: 'brown-sugar', name: { km: 'គុជស្ករត្នោត', en: 'Brown sugar pearl' }, color: '#FF8A3D', tint: '#FFEAD9', ink: '#8A3C00' },
  { id: 'tea', name: { km: 'តែ An Cha', en: 'An Cha tea' }, color: '#7BC043', tint: '#E8F6DA', ink: '#3A6B12' },
  { id: 'summer', name: { km: 'ភេសជ្ជៈរដូវក្តៅ', en: 'Summer specials' }, color: '#FFC233', tint: '#FFF4CC', ink: '#7A5200' },
  { id: 'new', name: { km: 'មុខថ្មី', en: 'New arrivals' }, color: '#9B5DE5', tint: '#F0E6FF', ink: '#5321A0' },
];

const en = (s: string): L10n => ({ km: s, en: s });
const slugify = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// cup looks by drink type
const milkTea = (liquid: string, top?: string): CupLook => ({ liquid, top });
const pearlMilk = (liquid: string, streak = '#7A4A1E', top?: string): CupLook => ({ liquid, streak, pearls: true, top });
const clearTea = (liquid: string, cubes?: string): CupLook => ({ liquid, cubes });
const CREAM = '#F6EFE0';
const BAKED = '#B8782E';

type Row = [no: number | undefined, name: string, price: number, look: CupLook, featured?: boolean];

const rows: Record<string, Row[]> = {
  'milk-tea': [
    [1, 'Taiwan Milk Tea', 1.5, milkTea('#D8B48C'), true],
    [2, 'Green Tea Milk Tea', 2.0, milkTea('#DCCFA0')],
    [3, 'Black Tea Milk Tea', 2.0, milkTea('#C79A6E')],
    [4, 'Matcha Latte', 2.0, { liquid: '#EEF0DE', streak: '#7E9B3E', top: '#9DB55A' }],
    [5, 'Oolong Milk Tea', 2.0, milkTea('#C8A27A')],
    [6, 'Butterfly Pea Milk Tea', 2.0, { liquid: '#E8EEFB', streak: '#3F5FD0', top: '#4A6BDB' }],
    [7, 'Japanese Milk Tea', 2.5, milkTea('#D2B48C')],
  ],
  macchiato: [
    [8, 'Taiwan Milk Tea Macchiato', 2.0, milkTea('#D8B48C', CREAM)],
    [9, 'Butterfly Pea Macchiato', 2.0, milkTea('#2E3A8C', CREAM)],
    [10, 'Black Tea Macchiato', 2.0, milkTea('#8A4A1E', CREAM)],
    [11, 'Green Tea Macchiato', 2.0, milkTea('#B5651D', CREAM)],
    [12, 'Matcha Latte Cream', 2.5, { liquid: '#A9C27A', top: CREAM }],
    [13, 'Oolong Tea Macchiato', 2.5, milkTea('#5A2A14', CREAM)],
    [14, 'Japanese Tea Macchiato', 2.5, milkTea('#9B4A1C', CREAM)],
    [15, 'Saffron Macchiato', 3.0, milkTea('#C9A227', CREAM)],
  ],
  'brown-sugar': [
    [16, 'Brown Sugar Pearl Fresh Milk', 2.5, pearlMilk('#F3E9DA'), true],
    [17, 'Brown Sugar Pearl Fresh Milk Vanilla', 2.5, pearlMilk('#F6EED8')],
    [18, 'Brown Sugar Pearl Fresh Milk Chocolate', 3.0, pearlMilk('#9A6A4A', '#4A2414')],
    [19, 'Brown Sugar Pearl Fresh Milk Matcha', 3.0, pearlMilk('#E6EDCC', '#7A4A1E', '#9DB55A'), true],
    [20, 'Brown Sugar Pearl Fresh Milk Avocado', 4.0, pearlMilk('#DCE6A8')],
    [21, 'Brown Sugar Pearl Fresh Milk Durian', 4.0, pearlMilk('#F3E1A0')],
  ],
  tea: [
    [22, 'Green Tea', 1.5, clearTea('#C8A54A')],
    [23, 'Oolong Tea', 1.5, clearTea('#8A3B1E')],
    [24, 'Black Tea', 1.5, clearTea('#6E2A12')],
    [25, 'Butterfly Pea Tea', 1.5, clearTea('#3B3FAE')],
    [26, 'Japanese Tea', 2.0, clearTea('#B8752E')],
    [27, 'Saffron Tea', 2.5, clearTea('#D9D23A')],
    [28, 'An Cha Fruit Tea', 3.0, clearTea('#C0283C', '#F2A33A'), true],
  ],
  summer: [
    [undefined, 'Brown Sugar Pearl Fresh Milk Red Pumpkin', 2.5, pearlMilk('#E8A33A', '#7A3E0C')],
    [undefined, 'An Cha Yakult Grapefruit Honey', 3.0, clearTea('#FFF1DE', '#F4A340')],
    [undefined, 'An Cha Fragrant Tea Mix Red Artichoke', 3.0, clearTea('#C2304A', '#7A1E3A')],
  ],
  new: [
    [29, 'Black Tea Salted Egg Cream', 2.5, milkTea('#4A2414', '#F2C14E')],
    [30, 'Purple Sweet Potato Black Pearl Fresh Milk', 2.5, pearlMilk('#C9A6E6', '#7B4FB0')],
    [31, 'Salted Egg Lava Brown Sugar Pearl Fresh Milk', 3.0, pearlMilk('#F3D77A', '#7A4A1E', '#F2C14E')],
    [32, 'Taiwan Milk Tea Salted Egg Cream', 3.0, milkTea('#D8B48C', '#F2C14E')],
    [33, 'Taiwan Milk Tea with Japanese Cheese Cake', 3.0, pearlMilk('#D8B48C', '#7A4A1E', '#5A3420')],
    [34, 'Baked Brown Sugar Milk Foam', 3.0, pearlMilk('#E9D2A8', '#7A4A1E', BAKED)],
    [35, 'Baked Brown Sugar Tea Foam', 3.0, pearlMilk('#C98A4A', '#6B3D16', BAKED)],
    [36, 'Baked Brown Sugar Milk Tea', 3.0, pearlMilk('#D9B98F', '#6B3D16', BAKED)],
    [37, 'Baked Brown Sugar Fresh Milk', 3.5, pearlMilk('#F3E9DA', '#7A4A1E', BAKED)],
    [38, 'Baked Brown Sugar Macadamia Milk Tea', 3.5, pearlMilk('#D9B98F', '#6B3D16', '#EFE2C8')],
    [39, 'Baked Brown Sugar Macadamia Fresh Milk', 3.5, pearlMilk('#F3E9DA', '#7A4A1E', '#EFE2C8')],
    [40, 'Golden Brown Sugar Pearl Fresh Milk', 8.0, pearlMilk('#F3E9DA', '#8A5A1A', '#E8C25A')],
    [41, 'Golden Brown Sugar Pearl Milk Tea', 8.5, pearlMilk('#D9B98F', '#8A5A1A', '#E8C25A')],
  ],
};

export const products: Product[] = Object.entries(rows).flatMap(([category, list]) =>
  list.map(([no, name, price, look, featured]) => ({
    slug: slugify(name),
    no,
    category,
    name: en(name),
    price,
    look,
    featured: !!featured,
    isNew: category === 'new',
  })),
);

export const sugarLevels = [0, 30, 50, 70, 100] as const;
export const iceLevels = [0, 30, 50, 100] as const;

export type Topping = { id: string; name: L10n; price: number };
export const toppings: Topping[] = (
  [
    ['Black Bubble', 0.5],
    ['White Bubble', 0.5],
    ['Strawberry Bubble', 0.5],
    ['Blueberry Bubble', 0.5],
    ['Aloe Vera Bubble', 0.5],
    ['Natural Purple Sweet Potato Bubble', 0.5],
    ['Water Chestnut Bubble', 0.8],
    ['Black Jelly', 0.5],
    ['Grass Jelly', 0.5],
    ['Oreo', 0.5],
    ['Golden', 5.0],
    ['Salted Egg', 1.0],
    ['Pudding Cheese', 1.0],
    ['Macchiato', 0.5],
    ['Red Bean', 0.5],
  ] as [string, number][]
).map(([name, price]) => ({ id: slugify(name), name: en(name), price }));

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
/** photo cropped from An cha's printed menu */
export const drinkPhoto = (p: Product) => `/photos/drinks/${p.slug}.webp`;
export const toppingPhoto = (t: Topping) => `/photos/toppings/${t.id}.webp`;
export const getCategory = (id: string) => categories.find((c) => c.id === id)!;
export const formatUSD = (n: number) => `$${n.toFixed(2)}`;
/** Riel rounded to the smallest note in circulation (100 riel by default). */
export const toKHR = (usd: number) => {
  const { khrPerUsd, khrRoundTo } = site.currency;
  return Math.round((usd * khrPerUsd) / khrRoundTo) * khrRoundTo;
};
export const formatKHR = (usd: number) => `${toKHR(usd).toLocaleString('en-US')} ៛`;
export const otherLocale = (l: Locale): Locale => (l === 'km' ? 'en' : 'km');
