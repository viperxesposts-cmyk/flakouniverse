# FLAKO UNIVERS — Luxury Gaming & Esports Storefront (Bangladesh)

Full-stack TypeScript e-commerce platform and hidden Admin Command Center (`FLAKO ADMIN OS`) engineered with React, Tailwind CSS, Express, Recharts, Zustand, and SQLite.

## Features

- **Storefront (`/`)**: 13-section dark luxury esports layout in BDT (`৳`), studio hardware imagery, collapsible categories & engineering pillars, quick-view modal, slide-over cart drawer, and wishlist persistence.
- **Catalog & Product Detail (`/shop`, `/category/:slug`, `/products/:slug`)**: Dynamic filtering/sorting, 2x2 technical specs, finish selector, device compatibility, verified gamer reviews, and Schema.org JSON-LD.
- **Bangladesh Checkout & Order Tracking (`/checkout`, `/track-order`)**: `01XXXXXXXXX` mobile validation, Dhaka / Outside Dhaka shipping logic (Free Express Shipping over `৳3,000`), coupon validation (`FLAKO10`, `ESPORTS20`, `DHAKA200`), and Cash on Delivery / bKash / Card options.
- **Hidden Admin OS (`/flako-secure-admin`)**: Role-based access (`Super Admin`, `Manager`, `Staff`), first-run credential claim or `ADMIN_SEED_PASSCODE` support, rate-limited login, optional TOTP 2FA, real-time SQLite KPIs & Recharts analytics, full CRUD, invoice printing, and live homepage section customization.
- **SEO**: Dynamic page titles/meta tags, `/sitemap.xml`, `/robots.txt`, and `noindex` headers on admin routes.

## Environment Variables

Copy `.env.example` to `.env` or configure in your hosting secrets:

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="https://your-domain.com"
ADMIN_SEED_PASSCODE=""
```

## Setup & Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

## Production Build & Start

```bash
npm run build
npm start
```
