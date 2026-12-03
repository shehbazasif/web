# Bazaar — a SvelteKit marketplace with seller verification

A full-stack marketplace built with **SvelteKit 2**, **Svelte 5** and **SQLite**. People can buy and sell products, and every seller has to pass two verification checks before they can list anything.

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

**Region-based pricing**
- Sellers price items in their own currency (PKR, USD, EUR, GBP, AED, SAR, INR, CAD, AUD).
- Each visitor sees prices in their local currency automatically. It's detected from the country header your host or CDN adds (Cloudflare, Vercel, CloudFront, Fly), or else from the browser's language.
- A currency menu in the header lets anyone switch; the choice is remembered.
- Listing pages show the seller's original price next to the converted one. Buyers pay in the currency they're viewing, and the order records both.
- Admins edit exchange rates on the admin page, or set `FX_API_URL` to refresh them every 6 hours.

**Security basics**: passwords hashed with scrypt (off the main thread), HTTP-only session cookies, server-side checks on every action (you can't buy your own item, change someone else's order, or open the admin page without the admin role), validated uploads (real file signature and 5 MB limit), and rate limits on login, sign-up and other form posts.

## Run it

```bash
cd marketplace
npm install
npm run dev          # http://localhost:5173
```

Production:

```bash
npm run build
npm start            # http://localhost:3000, one process per CPU core (set PORT and ORIGIN as needed)
```

Or with Docker: `docker build -t bazaar . && docker run -p 3000:3000 -v bazaar-data:/data bazaar`

The first start creates `.data/marketplace.db` with demo data:

| Role | Email | Password |
|---|---|---|
| Admin | admin@market.test | admin123 |
| Verified seller | ayesha@market.test | password123 |
| Verified seller | bilal@market.test | password123 |
| Verified seller (UK, prices in GBP) | james@market.test | password123 |
| Seller waiting for review | sara@market.test | password123 |

Delete the `.data` folder to reset everything.

## Configuration

Copy `.env.example` to `.env`:

- `DATA_DIR` — where the database file and uploads live (default `.data`).
- `WEB_CONCURRENCY` — number of server processes (default: one per CPU core).
- `FX_API_URL` — optional live exchange rates, e.g. `https://open.er-api.com/v6/latest/USD`.
- `ADDRESS_HEADER` / `XFF_DEPTH` — behind a proxy, read the real client IP (needed for per-user rate limits).
- `DEMO_MODE` — when not `false`, the verification code is shown on screen because no email provider is connected. Set it to `false` in production and send the code from `issueEmailCode()` in `src/lib/server/auth.ts` with your email service (Resend, SendGrid, SES…).

## Architecture: how it handles lots of users

```
             ┌──────── server.js (cluster) ─────────┐
requests ──▶ │ worker 1   worker 2   worker 3   ... │  one Node process per CPU core
             └─────┬──────────┬──────────┬──────────┘
                   │  prepared statements, WAL mode
                   ▼
            SQLite (marketplace.db)   +   uploads/ folder
```

- **One process per CPU core.** Node runs JavaScript on one thread, so `server.js` starts a worker per core. They share the port, and a crashed worker is replaced automatically.
- **SQLite in WAL mode.** All workers read at the same time; writes take turns and wait (up to 5 s) instead of failing. Queries are compiled once and reused.
- **Indexes for every browse filter**, including partial indexes that only cover live listings, and an **FTS5 full-text index** for search instead of slow `LIKE '%…%'`.
- **Pagination**: 24 listings per page, never "load everything".
- **Micro-cache for logged-out visitors**: a page is rendered at most once every 5 s per URL and currency. If many people request it at the same moment, one render serves them all. Logged-in users always get fresh pages.
- **No overselling**: checkout runs in one transaction and decrements stock with `WHERE stock >= qty`. If two people buy the last item at the same moment, one succeeds and the other gets a clear message.
- **Nothing blocks the server**: password hashing runs on a background thread pool, and images are streamed from disk.
- **Rate limits** on login, sign-up, email codes and other form posts; a `/healthz` endpoint for load balancers; graceful shutdown on deploy.

### Load test results

On a 4-core machine (the load generator ran on the same machine, using one of the cores) with **50,000 listings** in the database, using `npm run loadtest`:

| Scenario | Requests/second | 99% answered within | Failed |
|---|---|---|---|
| Old version (JSON file, 1 process), 1,000 connections | ~1,000 | 681 ms | 455 timeouts |
| 1,000 logged-out visitors, nonstop | **~10,500** | 211 ms | 0 |
| 500 logged-in users, nonstop | ~2,300 | 313 ms | 0 |
| 1,000 logged-in users, nonstop | ~2,300 | 775 ms | 0.5% |

"1,000 connections nonstop" means each one sends its next request the moment the last finishes. 1,000 real people, who pause to read between clicks, produce roughly 100–300 requests per second, well within capacity.

### When you outgrow one server

SQLite on one machine comfortably serves thousands of daily users. When you need more than one server:
1. Move the database to Postgres (all SQL is in `src/lib/server/*.ts`).
2. Move uploads to object storage (S3, Cloudflare R2).
3. Move rate-limit counters and the page cache to Redis so all servers share them.
4. Put a CDN in front for static files and images.

## Before going live

- **Email**: connect a provider as described above.
- **Payments**: checkout records the order without charging. Plug in Stripe, JazzCash, Easypaisa or similar in `checkout()` in `src/lib/server/orders.ts`.
- **Backups**: copy `marketplace.db` regularly (for example with [Litestream](https://litestream.io) to S3).
- **Hosting**: needs a Node host with a persistent disk, such as Render (a `render.yaml` blueprint is included), Railway, Fly.io or a VPS. Serverless hosts like Netlify and Vercel won't keep the SQLite file.

## Project layout

```
src/
server.js                    multi-process production entry
scripts/loadtest.js          load test (npm run loadtest)
src/
  hooks.server.ts            session, currency, rate limits, page cache
  lib/currency.ts            currencies, conversion, formatting, country → currency
  lib/server/db/             SQLite connection, migrations, demo seed
  lib/server/*.ts            users, listings, orders, verifications, rates, auth, uploads
  lib/components/            ListingCard, ListingForm, Price, ProductImage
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
    currency                 saves the currency picked in the header menu
    healthz                  health check
```
