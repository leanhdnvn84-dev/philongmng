# An cha 安茶 — brand website (phase 0)

Static Next.js site, Khmer (default) + English. No checkout, POS or payments yet.

## Run
```bash
npm install
npm run dev        # http://localhost:3100
npm run build      # static export → out/
```

## Deploy (Cloudflare)
- Standard (from a normal machine): `npx wrangler pages deploy out --project-name an-cha`
- Fallback used from the cloud dev environment: `CLOUDFLARE_ACCOUNT_ID=… ./scripts/deploy_worker.sh`
  (bundles `out/` into one Worker at `an-cha.<subdomain>.workers.dev`).

## Where to edit content
| What | File |
|---|---|
| Menu, prices, toppings (real printed menu) | `src/data/menu.ts` |
| Phone, email, socials, stores, demo banner | `src/data/site.ts` |
| All UI text (km / en) | `src/i18n/dict.ts` |
| Logo (cut from the original artwork) | `src/components/Logo.tsx`, `public/brand/` |

## Before launch
- [x] Real menu and prices entered (from the printed Summer menu)
- [x] Brand confirmed menu, prices, opening hours and riel rate; demo banner off, indexing on → set `demoNotice: false` (also removes `noindex`)
- [ ] Native Khmer speaker reviews every Khmer string
- [x] Original logo installed (emblem, wordmark, favicons)
- [ ] Add real social links; point the domain to Cloudflare
- [ ] Verify any "healthy" claim or remove it from the tagline
