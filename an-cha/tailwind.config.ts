import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: '#B58B32',
        champagne: '#E2C57B',
        cream: '#FAF7EF',
        forest: '#263E35',
        leaf: '#A8B7A0',
        bark: '#35271F',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
      },
    },
  },
  plugins: [],
};
export default config;
