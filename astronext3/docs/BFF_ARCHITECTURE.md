# AstroNext — Next.js BFF & Commerce Layer

> How **astronext3** (Next.js) and **astro-backend** (FastAPI) divide responsibility.  
> See also [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) for the full backend roadmap.

---

## Overview

```mermaid
flowchart LR
  Browser --> NextBFF["Next.js /api/* BFF"]
  Browser --> Firebase
  NextBFF --> FastAPI["astro-backend /api/v1"]
  NextRSC["Next RSC / server libs"] --> FastAPI
  NextRSC --> Shopify
  NextBFF --> Shopify
  FastAPI --> MySQL
  FastAPI --> PayU
  FastAPI --> AiSensy
```

| Deployable | Role |
|------------|------|
| **astro-backend** | Identity (OTP, Google JWT), MySQL, PayU signing, consultation billing, astrologers (OpenSearch), post-payment Shopify order sync |
| **astronext3** | Public UI, SEO, **BFF proxies** to FastAPI, **Shopify commerce BFF** (catalog + cart validation) |

The browser should **never** call `localhost:8000` or production API hosts directly. Server code uses **`ASTRONEXT_API_URL`** only (not `NEXT_PUBLIC_*`).

---

## Environment variables

| Variable | Where | Purpose |
|----------|--------|---------|
| `ASTRONEXT_API_URL` | Next server (`.env.local`) | FastAPI base URL for BFF + RSC |
| `JWT_SECRET` | Next server + backend | Verify access JWT in middleware / `/api/auth/me` (issuance stays on backend) |
| `SHOPIFY_*` | Next server only | Admin/Storefront tokens, catalog, cart repricing |
| `NEXT_PUBLIC_FIREBASE_*` | Browser | Google sign-in popup |
| `AISENSY_*`, `PAYU_*`, `MYSQL_*` | **backend only** | OTP, payments, database |

Do **not** set `NEXT_PUBLIC_API_URL` — it exposed the backend URL to the client bundle.

---

## BFF routes (proxy → `/api/v1`)

Implemented under `src/app/api/`. Each route forwards to `getBackendApiBase()`:

| Next route | Backend |
|------------|---------|
| `/api/auth/*` | `/api/v1/auth/*` |
| `/api/astrologers` | `/api/v1/astrologers` |
| `/api/addresses` | `/api/v1/addresses` (JWT or guest `user_id` + `phone`) |
| `/api/payments/*` | `/api/v1/payments/*` |

Client modules call same-origin `/api/...` only (`src/lib/auth.ts`, `checkout.ts`, `payments.ts`, etc.).

---

## Shopify-as-Next-BFF (commerce)

Product catalog and checkout **price integrity** for the Divine Store live in Next, not in FastAPI.

| Concern | Location | Notes |
|---------|----------|--------|
| Product list / PDP | `src/lib/storeProducts.ts`, `src/lib/shopify/*` | Admin GraphQL, Storefront token, or public `products.json` |
| Catalog enrichment | `src/lib/divineStoreCatalog.ts` + JSON | Mantras, inclusions — display metadata |
| Cart repricing | `POST /api/shopify/validate-cart` | Re-fetches live Shopify prices before checkout |
| PayU + order rows | astro-backend | `POST /api/v1/payments/payu/init`, MySQL `store_orders` |
| Shopify fulfillment | astro-backend | After PayU success — `sync-shopify` |

**Why split:** Shopify Admin credentials stay on the Next deploy; the backend owns money movement and durable orders. Avoid duplicating catalog APIs in FastAPI unless you centralize all commerce on one service.

**Checkout flow:**

1. Browser cart → `validate-cart` (Next + Shopify)
2. `payu/init` (BFF → backend) with repriced lines + totals
3. Redirect HTML form → PayU (backend-generated hash)
4. Webhook / return → backend updates order → optional Shopify order create

---

## Address API auth (guest + JWT)

| Mode | Request | Backend check |
|------|---------|----------------|
| Signed-in | `Authorization: Bearer <JWT>` | `sub` from JWT |
| Guest checkout | `user_id` + `phone` (query on GET, body on POST) | Phone must map to that `user_id` in MySQL (`auth_service.verify_guest_user_id`) |

The Next `/api/addresses` route enforces the same rules before proxying. Direct calls to `:8000` are also protected.

---

## Server-only backend access

These skip the browser BFF but still use `ASTRONEXT_API_URL`:

- `src/lib/server/astrologerMeta.ts` — SSR metadata for astrologer pages
- `src/lib/server/requestAuth.ts` — guest phone verification for addresses BFF

---

## Related docs

- [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) — domain model, phased rollout, env reference
- [SEO_AUDIT.md](./SEO_AUDIT.md) — public site metadata
