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
| Menu, prices, toppings (DEMO data) | `src/data/menu.ts` |
| Phone, email, socials, stores, demo banner | `src/data/site.ts` |
| All UI text (km / en) | `src/i18n/dict.ts` |
| Logo (placeholder — replace with original) | `src/components/Logo.tsx`, `public/brand/` |

## Before launch
- [ ] Brand confirms menu, prices, opening hours → set `demoNotice: false` (also removes `noindex`)
- [ ] Native Khmer speaker reviews every Khmer string
- [ ] Replace placeholder logo/favicon with original files
- [ ] Add real social links; point the domain to Cloudflare
- [ ] Verify any "healthy" claim or remove it from the tagline
