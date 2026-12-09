# DiXe — DixePrivate.com

*Đi xe riêng. Trọn đường an tâm. · Private rides, quiet confidence.*

Bilingual (Tiếng Việt / English) booking site for DiXe, a private car service.
Next.js 16 · Supabase · Vercel · Cloudflare DNS · Stripe (optional) · Google Maps (for any-address pricing) · Twilio SMS (optional).

## What it does

- **/** — booking page. One way, round trip or by the hour; pickup, up to 3 stops, drop-off; popular destinations with flat prices; automatic price for any other address; pay by card, Zelle or Venmo.
- **/pay/CODE** — payment page for one booking (used after A.T. sends a quote).
- **/admin** — A.T.'s dashboard: see bookings, send a price for quote requests, mark paid, confirm with driver details (texts the customer), complete or cancel. Also makes personal client links.

Prices are always recalculated on the server; the browser's number is never trusted.

## Pricing

Edit **`src/config/business.ts`**.

- **Popular destinations** (SNA, Disneyland, LAX, LGB, Universal, San Diego, Santa Barbara, Las Vegas, San Francisco) have flat prices when the pickup is near home base.
- **Any other address** is priced by distance once `GOOGLE_MAPS_API_KEY` is set:
  `base + loop miles × per-mile rate`, where loop miles = **garage → pickup → stops → drop-off → garage**
  (home base = `baseAddress`, Westminster). Never below the minimum fare ($75 sedan / $95 SUV / $140 van), rounded to $5.
  Without the Google key, these become quote requests that A.T. prices by hand in `/admin`.
- Round trips: 10% off. Hourly: 3-hour minimum. Child seat: +$15.

## Run it on the laptop (Windows)

```powershell
cd C:\dev\dixe-private
npm install
npm run dev     # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

Settings live in `.env.local` (copy from `.env.example`). Never commit it.

## Supabase

1. New project → SQL Editor → run `supabase/migrations/001_bookings.sql`, then `002_loop_miles.sql`.
2. Project Settings → API → **Project URL** → `SUPABASE_URL`, **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`.

## Environment variables (same in `.env.local` and Vercel)

| Variable | Needed? | What it is |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://dixeprivate.com` on Vercel, `http://localhost:3000` locally |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Yes | From Supabase |
| `ADMIN_PASSWORD`, `ADMIN_COOKIE_SECRET` | Yes | Admin sign-in; the secret is any long random text |
| `GOOGLE_MAPS_API_KEY` | For any-address pricing | Places API (New) + Routes API |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Optional | Card / Apple Pay |
| `TWILIO_*`, `OWNER_PHONE` | Optional | Text alerts (`OWNER_PHONE=+17147464896`) |

## Google Maps key (any-address pricing)

1. console.cloud.google.com → new project "dixeprivate" → set up billing.
2. APIs & Services → Library → enable **Places API (New)** and **Routes API**.
3. Credentials → Create API key → Restrict key → API restrictions: only those two APIs.
4. Put it in `GOOGLE_MAPS_API_KEY` (local and Vercel). The key is used only on the server.
5. Optional: Billing → Budgets & alerts → set a monthly budget alert.

## Go live

### 1. Push to GitHub

```powershell
cd C:\dev\dixe-private
git init
git add .
git status          # check: .env.local must NOT be listed
git commit -m "DiXe booking site v1"
git branch -M main
git remote add origin https://github.com/YOUR-USER/dixeprivate.git
git push -u origin main
```

### 2. Vercel

Project → Settings → Environment Variables → add every variable above (Production) → Deployments → Redeploy.

### 3. Domain with Cloudflare DNS

1. Vercel → Project → Settings → Domains → add `dixeprivate.com` and `www.dixeprivate.com` (redirect www → apex).
2. Vercel shows the exact records for each. Copy them as shown (they can be project-specific).
3. Cloudflare → dixeprivate.com → DNS → Records → delete any old A/AAAA/CNAME on `@` and `www`, then add Vercel's records with **Proxy status: DNS only (grey cloud)**.
4. Wait for Vercel to show **Valid Configuration**; it issues the SSL certificate automatically.
5. Update `NEXT_PUBLIC_SITE_URL=https://dixeprivate.com` in Vercel and redeploy.

### 4. Stripe webhook (when cards are on)

Stripe → Developers → Webhooks → endpoint `https://dixeprivate.com/api/stripe/webhook`, event `checkout.session.completed` → signing secret → `STRIPE_WEBHOOK_SECRET` → redeploy.

## Personal client links

`/admin` → "Make a client link", or by hand:
`https://dixeprivate.com/?name=Minh&lang=en&dest=lax&car=suv&date=2027-02-03&time=14:30`

Supported: `name, phone, lang (vi|en), trip (oneway|roundtrip|hourly), pickup, dropoff, dest (sna, disneyland, lax, lgb, universal, sandiego, santabarbara, lasvegas, sanfrancisco), car (sedan|suv|van), date, time, flight, hours`.

## Booking statuses

`quote_requested` → `awaiting_payment` → `paid` → `confirmed` → `completed` (or `cancelled`).
Zelle/Venmo bookings stay `awaiting_payment` until A.T. checks the money arrived and taps **Mark paid**.

## Brand files

`public/logo-dixe.svg` (dark text), `public/logo-dixe-light.svg` (for dark backgrounds), `src/app/icon.svg` (favicon), `src/app/apple-icon.png` (phone home screen).
