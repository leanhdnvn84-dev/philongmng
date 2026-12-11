# Phi Long Service: rules for every working session

Field-service app for Phi Long (repairs for outside customers). Read `README.md` and the design in
`docs/superpowers/specs/` first.

- Stack: Cloudflare Worker (`worker/`), static files (`public/`), D1 (`db/migrations/`), R2 for photos. Plain JS, no build.
- Code, comments, commits in English. UI and talk with the owner in Vietnamese.
- Money: whole VND. Totals are computed on the server from quote items; never trust a client total.
  A job is paid only when office/owner closes it.
- Migrations are additive (`db/migrations/NNN_*.sql`); tests load every file in that folder in order.
- Every API change needs a test in `tests/api_test.mjs`; run `npm test` before committing.
- Never put secrets in code or git (`SETUP_KEY`, `TELEGRAM_*`, `SEPAY_API_KEY` are Worker secrets; `.dev.vars` is git-ignored).
- No shared database with camnow.
