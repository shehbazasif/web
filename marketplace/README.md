# Bazaar — a SvelteKit marketplace with seller verification

A full-stack marketplace built with **SvelteKit 2** and **Svelte 5**. People can buy and sell products, and every seller has to pass two verification checks before they can list anything.

## Features

**Verification**
- **Email verification** — new accounts get a 6-digit code (expires in 15 minutes, can be resent). Buying and selling are locked until the email is confirmed.
- **Seller identity verification** — sellers submit their legal name, phone, ID type/number, address and a photo or scan of their ID.
- **Admin review queue** — admins approve or reject requests (a note is required when rejecting), and can revoke a seller later.
- **Verified badge** on listings, seller profiles, cart and orders; buyers can filter to verified sellers only.
- ID documents are private: only the owner and admins can open them.

**Buying**
- Browse, search, filter by category, condition and price, sort by newest or price.
- Cart with quantity limits by stock, checkout with shipping details, cash on delivery or card (demo — nothing is charged).
- A cart with items from several sellers becomes one order per seller.
- Confirm delivery, then rate and review the seller.

**Selling**
- Create, edit and remove listings with a photo upload.
- Seller dashboard: revenue, orders to ship, units sold, listings with stock.
- Mark orders as shipped; cancelling an unshipped order returns the stock.
- Public seller profile with rating, sales count and reviews.

**Security basics**: passwords hashed with scrypt, HTTP-only session cookies, server-side checks on every action (you can't buy your own item, change someone else's order, or open the admin page without the admin role), and validated uploads (type and 5 MB limit).

## Run it

```bash
cd marketplace
npm install
npm run dev          # http://localhost:5173
```

Production:

```bash
npm run build
node build           # http://localhost:3000 (set PORT and ORIGIN as needed)
```

The first start creates `.data/db.json` with demo data:

| Role | Email | Password |
|---|---|---|
| Admin | admin@market.test | admin123 |
| Verified seller | ayesha@market.test | password123 |
| Verified seller | bilal@market.test | password123 |
| Seller waiting for review | sara@market.test | password123 |

Delete the `.data` folder to reset everything.

## Configuration

Copy `.env.example` to `.env`:

- `DATA_DIR` — where the database file and uploads live (default `.data`).
- `DEMO_MODE` — when not `false`, the verification code is shown on screen because no email provider is connected. Set it to `false` in production and send the code from `issueEmailCode()` in `src/lib/server/auth.ts` with your email service (Resend, SendGrid, SES…).

## Before going live

- **Database**: `src/lib/server/db.ts` is a JSON file store for a single Node process. Move to Postgres or SQLite for real traffic.
- **Email**: connect a provider as described above.
- **Payments**: checkout records the order without charging. Plug in Stripe, JazzCash, Easypaisa or similar in the `checkout` action in `src/routes/cart/+page.server.ts`.
- **Hosting**: this uses `@sveltejs/adapter-node`, so it needs a Node host with a persistent disk (Render, Railway, Fly.io, a VPS). It won't keep data on serverless platforms like Netlify or Vercel without a real database.

## Project layout

```
src/
  hooks.server.ts            session cookie → locals.user
  lib/server/db.ts           data model, JSON store, demo seed
  lib/server/auth.ts         sessions, email codes, page guards
  lib/server/uploads.ts      photo and ID document uploads
  lib/components/            ListingCard, ListingForm, ProductImage
  routes/
    +page                    browse and search
    listings/[id]            product page, add to cart / buy now
    sell, sell/[id]          create and edit listings (verified sellers only)
    cart                     cart and checkout
    orders                   purchases and sales, ship / receive / cancel / review
    dashboard                seller stats and listings
    account/verification     identity verification
    verify-email             6-digit email code
    admin                    verification review queue
    sellers/[id]             public seller profile
```
