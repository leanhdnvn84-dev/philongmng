# Phi Long Service: design (v1)

Date: 2026-12-11. Owner decision: Phi Long repairs for outside customers; build "like camnow" (same Cloudflare
skeleton), business logic rewritten for field service. The Next.js building-management skeleton is dropped (it was ~1,000
lines, one API, never ran); its schema is kept in `docs/legacy/` for reference.

## Why
Phi Long takes repair jobs from outside customers (electrical, plumbing, air-con, ...). Today jobs, quotes, technicians and
proof of work live in phone calls and chat. The system has to make each job traceable from request to payment and give the
customer a written quote and a signed record before money changes hands.

## Goals (v1)
1. Customer sends a repair request on the web (or the office enters a phone call) and gets a private tracking link.
2. Office or technician writes a quote (labour + materials); the customer approves or rejects it on the link, or the office
   records a phone approval (audited). Work cannot start or finish without an approved current quote.
3. Office offers the job to a technician; the technician accepts or declines within a time limit.
4. Technician app: arrive (GPS), photos before (required to start), materials used, photos after, customer signature
   on the technician's phone (required to finish), cash collected.
5. Office closes the job when the money is confirmed (cash or transfer); amounts different from the quote need a note.
6. Warranty: finishing sets `warranty_until` from the service; the customer can open a warranty claim from the link.
7. Staff login (phone + password, lockout), roles owner / office / tech, audit log, Telegram alerts to the office.

## Non-goals (v1, on purpose)
- Automatic payment confirmation. Update 2026-12-11: Phi Long is in Vietnam, so a VietQR code (account, amount, job
  code as note) is shown to the customer; a person still confirms the money arrived. Auto-confirm needs a bank-statement
  service. Update: SePay webhook added (`worker/bank.js`): transfers are matched to jobs by the PLxxxxx note and shown
  as evidence; closing the job stays a person's decision.
- Android background app, live map: the web app sends position while open; camnow's Android app was never built either.
- Update: technician cash balance (collected - handed over) and periodic maintenance contracts (daily cron creates
  pre-priced jobs) were added after v1 (`worker/cash.js`, `worker/contracts.js`).
- Inventory/stock, invoices (VAT), customer accounts, SMS/Zalo sending.
- Menu, cart, promos, loyalty from camnow.

## Anti-goals
- Marking a job paid on anyone's say-so but office/owner.
- Prices typed by the customer's browser: totals are always computed on the server from quote items.
- Sharing a database with camnow.

## Approaches considered
- A. Extend the Next.js + Supabase skeleton: almost nothing to extend, needs a paid host and a second stack.
- B. Fork camnow and delete the F&B parts: ~24k lines built around "orders"; most of the work would be deleting and renaming.
- C. (chosen) New small codebase on camnow's skeleton: Cloudflare Worker + static assets + D1 + R2, plain JS, same test
  style (in-memory SQLite). Reuses camnow's ideas (offers with timer, staff auth with lockout, proof photos, audit,
  Telegram), not its files.

## Calls made by the builder (owner can change)
- Language: Vietnamese UI only. Currency: VND, whole numbers. Time: UTC+7.
- A technician may write and send a quote from the job site (reality of repairs); the office gets a Telegram alert.
- A before photo is required to start; an after photo and a signature are required to finish.
- Offer timeout: 10 minutes (setting `offer_minutes`).
- The customer can cancel only before work starts.
- Warranty claims start with an approved zero quote; if the fault is not covered the office sends a new quote.
