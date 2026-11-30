import type { Locale } from './config';

/**
 * UI strings. Khmer is the default language. All Khmer and Chinese copy must
 * be reviewed by a native speaker before launch.
 */
const en = {
  nav: { home: 'Home', menu: 'Menu', story: 'Our story', stores: 'Stores', contact: 'Contact' },
  brandLine: 'Healthy milk tea',
  slogan: "Eat less sugar! You're sweet enough already ♥",
  demo: 'Demo site — menu, prices and hours are waiting for confirmation from An cha.',
  hero: {
    title: 'Less sugar.\nMore love.',
    lead: 'Every drink can be made at the sweetness you choose. Try it on the cup.',
    sugarLabel: 'Sweetness',
    sugarHint: {
      0: 'No sugar — just tea and milk.',
      30: 'A touch of sweetness. Our favourite.',
      50: 'Half sweet, balanced.',
      70: 'Sweet, still gentle.',
      100: 'Full sweet, the classic way.',
    } as Record<number, string>,
    cta: 'See the menu',
    call: 'Call to order',
  },
  home: {
    categoriesTitle: 'Find your cup',
    favouritesTitle: 'Most ordered',
    viewAll: 'View full menu',
    howTitle: 'How to order',
    howSteps: [
      { t: 'Pick a drink', d: 'Browse the menu and open the drink you want.' },
      { t: 'Set it your way', d: 'Choose size, sugar, ice and toppings. The price updates as you go.' },
      { t: 'Send your order', d: 'Call the shop or copy your order and send it in a message. Pick up when it is ready.' },
    ],
    storyTitle: 'Taiwanese tea, made for Phnom Penh',
    storyBody:
      'An cha brings Taiwanese milk tea to Phnom Penh with one simple idea: you decide how sweet your drink is. Less sugar, the same good tea.',
    storyCta: 'Read our story',
    visitTitle: 'Visit us',
  },
  menu: {
    title: 'Menu',
    lead: 'Every drink comes in M or L, with the sugar and ice level you choose.',
    all: 'All',
    from: 'from',
    best: 'Best seller',
    new: 'New',
    empty: 'No drinks in this category yet.',
  },
  product: {
    back: 'Back to menu',
    size: 'Size',
    sugar: 'Sugar',
    ice: 'Ice',
    iceNames: { 0: 'No ice', 30: 'Less', 50: 'Normal', 100: 'Extra' } as Record<number, string>,
    toppings: 'Toppings',
    optional: 'optional',
    qty: 'Quantity',
    total: 'Total',
    decrease: 'Decrease quantity',
    increase: 'Increase quantity',
    yourOrder: 'Your order',
    copy: 'Copy order',
    copied: 'Order copied — paste it into a message to the shop.',
    call: 'Call to order',
    related: 'You may also like',
    orderLine: 'Order',
  },
  story: {
    title: 'Our story',
    lead: 'Tea from Taiwan. Sweetness on your terms.',
    blocks: [
      {
        t: 'The tea',
        d: 'Our drinks start with Taiwanese tea traditions — black tea, roasted oolong and green tea — brewed fresh through the day.',
      },
      {
        t: 'Less sugar, more love',
        d: 'Sweetness should be a choice. Every drink can be ordered from 0% to 100% sugar, and we suggest 30% to anyone trying us for the first time.',
      },
      {
        t: 'In Phnom Penh',
        d: 'Our first shop is in Toul Tompoung. Come by, sit down, and tell us how you like your cup.',
      },
    ],
    pending: 'The full brand story, founder notes and photos will be added with An cha.',
  },
  stores: {
    title: 'Stores',
    lead: 'Come visit, or call ahead and pick up.',
    hours: 'Opening hours',
    unconfirmed: 'to be confirmed',
    directions: 'Get directions',
    call: 'Call',
  },
  contact: {
    title: 'Contact',
    lead: 'Questions, large orders or events — reach us directly.',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
  },
  footer: { rights: 'An cha Taiwan Milk Tea', tagline: 'Tea is love.' },
  nav2: { order: 'Order' },
};

export type Dict = typeof en;

const km: Dict = {
  nav: { home: 'ទំព័រដើម', menu: 'ម៉ឺនុយ', story: 'រឿងរ៉ាវយើង', stores: 'ហាង', contact: 'ទំនាក់ទំនង' },
  brandLine: 'តែទឹកដោះគោសុខភាព',
  slogan: 'ញ៉ាំស្ករតិច! អ្នកផ្អែមគ្រប់គ្រាន់ហើយ ♥',
  demo: 'គេហទំព័រសាកល្បង — ម៉ឺនុយ តម្លៃ និងម៉ោងបើក កំពុងរង់ចាំការបញ្ជាក់ពី An cha។',
  hero: {
    title: 'ស្ករតិច។\nស្រឡាញ់ច្រើន។',
    lead: 'ភេសជ្ជៈគ្រប់មុខ អាចធ្វើតាមកម្រិតផ្អែមដែលអ្នកជ្រើសរើស។ សាកល្បងលើកែវនេះ។',
    sugarLabel: 'កម្រិតផ្អែម',
    sugarHint: {
      0: 'គ្មានស្ករ — មានតែតែ និងទឹកដោះគោ។',
      30: 'ផ្អែមបន្តិច។ ជម្រើសដែលយើងចូលចិត្ត។',
      50: 'ផ្អែមពាក់កណ្តាល ល្មមល្អ។',
      70: 'ផ្អែម តែនៅស្រាល។',
      100: 'ផ្អែមពេញ តាមបែបបុរាណ។',
    },
    cta: 'មើលម៉ឺនុយ',
    call: 'ទូរស័ព្ទកុម្ម៉ង់',
  },
  home: {
    categoriesTitle: 'ស្វែងរកកែវរបស់អ្នក',
    favouritesTitle: 'កុម្ម៉ង់ច្រើនបំផុត',
    viewAll: 'មើលម៉ឺនុយទាំងអស់',
    howTitle: 'របៀបកុម្ម៉ង់',
    howSteps: [
      { t: 'ជ្រើសភេសជ្ជៈ', d: 'មើលម៉ឺនុយ ហើយបើកភេសជ្ជៈដែលអ្នកចង់បាន។' },
      { t: 'កំណត់តាមចិត្ត', d: 'ជ្រើសទំហំ ស្ករ ទឹកកក និងគ្រឿងបន្ថែម។ តម្លៃប្តូរភ្លាមៗ។' },
      { t: 'ផ្ញើការកុម្ម៉ង់', d: 'ទូរស័ព្ទទៅហាង ឬចម្លងការកុម្ម៉ង់ ហើយផ្ញើជាសារ។ មកយកពេលរួចរាល់។' },
    ],
    storyTitle: 'តែតៃវ៉ាន់ សម្រាប់ភ្នំពេញ',
    storyBody:
      'An cha នាំយកតែទឹកដោះគោតៃវ៉ាន់មកភ្នំពេញ ជាមួយគំនិតសាមញ្ញមួយ៖ អ្នកជាអ្នកសម្រេចថាភេសជ្ជៈផ្អែមប៉ុណ្ណា។ ស្ករតិច តែរសជាតិតែនៅដដែល។',
    storyCta: 'អានរឿងរ៉ាវយើង',
    visitTitle: 'មកលេងយើង',
  },
  menu: {
    title: 'ម៉ឺនុយ',
    lead: 'ភេសជ្ជៈគ្រប់មុខមានទំហំ M ឬ L ជាមួយកម្រិតស្ករ និងទឹកកកតាមចិត្ត។',
    all: 'ទាំងអស់',
    from: 'ចាប់ពី',
    best: 'លក់ដាច់',
    new: 'ថ្មី',
    empty: 'មិនទាន់មានភេសជ្ជៈក្នុងប្រភេទនេះទេ។',
  },
  product: {
    back: 'ត្រឡប់ទៅម៉ឺនុយ',
    size: 'ទំហំ',
    sugar: 'ស្ករ',
    ice: 'ទឹកកក',
    iceNames: { 0: 'គ្មានទឹកកក', 30: 'តិច', 50: 'ធម្មតា', 100: 'ច្រើន' },
    toppings: 'គ្រឿងបន្ថែម',
    optional: 'ស្រេចចិត្ត',
    qty: 'ចំនួន',
    total: 'សរុប',
    decrease: 'បន្ថយចំនួន',
    increase: 'បង្កើនចំនួន',
    yourOrder: 'ការកុម្ម៉ង់របស់អ្នក',
    copy: 'ចម្លងការកុម្ម៉ង់',
    copied: 'បានចម្លង — បិទភ្ជាប់ក្នុងសារផ្ញើទៅហាង។',
    call: 'ទូរស័ព្ទកុម្ម៉ង់',
    related: 'អ្នកប្រហែលជាចូលចិត្ត',
    orderLine: 'កុម្ម៉ង់',
  },
  story: {
    title: 'រឿងរ៉ាវយើង',
    lead: 'តែពីតៃវ៉ាន់។ ភាពផ្អែមតាមចិត្តអ្នក។',
    blocks: [
      {
        t: 'តែ',
        d: 'ភេសជ្ជៈរបស់យើងចាប់ផ្តើមពីប្រពៃណីតែតៃវ៉ាន់ — តែខ្មៅ តែអ៊ូឡុងដុត និងតែបៃតង — ឆុងស្រស់ពេញមួយថ្ងៃ។',
      },
      {
        t: 'ស្ករតិច ស្រឡាញ់ច្រើន',
        d: 'ភាពផ្អែមគួរតែជាជម្រើស។ ភេសជ្ជៈគ្រប់មុខអាចកុម្ម៉ង់ពីស្ករ 0% ដល់ 100% ហើយយើងណែនាំ 30% សម្រាប់អ្នកសាកល្បងលើកដំបូង។',
      },
      {
        t: 'នៅភ្នំពេញ',
        d: 'ហាងដំបូងរបស់យើងនៅទួលទំពូង។ សូមអញ្ជើញមក អង្គុយ ហើយប្រាប់យើងពីរបៀបដែលអ្នកចូលចិត្ត។',
      },
    ],
    pending: 'រឿងរ៉ាវពេញលេញ និងរូបថត នឹងបន្ថែមជាមួយ An cha។',
  },
  stores: {
    title: 'ហាង',
    lead: 'អញ្ជើញមកលេង ឬទូរស័ព្ទមុន ហើយមកយក។',
    hours: 'ម៉ោងបើក',
    unconfirmed: 'រង់ចាំបញ្ជាក់',
    directions: 'មើលផ្លូវ',
    call: 'ទូរស័ព្ទ',
  },
  contact: {
    title: 'ទំនាក់ទំនង',
    lead: 'សំណួរ ការកុម្ម៉ង់ច្រើន ឬកម្មវិធី — ទាក់ទងយើងផ្ទាល់។',
    phone: 'ទូរស័ព្ទ',
    email: 'អ៊ីមែល',
    address: 'អាសយដ្ឋាន',
  },
  footer: { rights: 'An cha Taiwan Milk Tea', tagline: 'តែ គឺជាសេចក្តីស្រឡាញ់។' },
  nav2: { order: 'កុម្ម៉ង់' },
};

const dicts: Record<Locale, Dict> = { en, km };
export const getDict = (l: Locale): Dict => dicts[l];
