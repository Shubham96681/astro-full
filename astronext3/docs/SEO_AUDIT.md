# AstroNext (`astronext3`) — SEO Audit (Refresh)

**Audit type:** Codebase review (no live production crawl)  
**Date:** June 2026  
**Scope:** Current working tree in `astronext3`

---

## Overall SEO score: **78 / 100**

| Area | Score | Weight |
|------|-------|--------|
| Technical SEO | **77 / 100** | 35% |
| On-page SEO | **80 / 100** | 35% |
| Content & intent coverage | **75 / 100** | 20% |
| Performance (SEO-impacting) | **72 / 100** | 10% |

### Verdict

SEO implementation is now materially stronger than the previous audit: sitemap, robots, per-page metadata, canonical URLs, and JSON-LD are in place.  
The highest remaining gains are from **metadata consistency at root**, **duplicate route handling (`/estore`)**, and **Core Web Vitals improvements**.

---

## Highest-priority findings

### 1) Root metadata configuration is partially regressed (High)

`src/lib/seo/metadata.ts` has `rootLayoutMetadata()` with `metadataBase`, title template, OG defaults, and Twitter defaults, but `src/app/layout.tsx` currently exports a hardcoded minimal metadata object and does not call it.

**Impact**
- Non-overridden pages can miss standardized root metadata behavior.
- Root-level consistency (title template / metadata base behavior) is weaker than intended.

**Fix**
- Replace root metadata in `src/app/layout.tsx` with `...rootLayoutMetadata()`.

---

### 2) Duplicate/legacy `/estore` route remains indexable (High)

`src/app/(site)/estore/page.tsx` exists with no dedicated metadata/canonical/noindex and is not represented in sitemap.  
Primary store route is `/divine-store`.

**Impact**
- Potential duplicate content/crawl waste and canonical ambiguity.

**Fix (choose one)**
1. 308 redirect `/estore` -> `/divine-store` (preferred), or  
2. add `noindex` + canonical to `/divine-store`.

---

### 3) Performance SEO ceiling remains (Medium)

- `next.config.ts` keeps `images.unoptimized: true`.
- Root layout still loads many Google font families in one request.

**Impact**
- Higher risk to LCP/CLS/FCP and weaker CWV outcomes, especially on mobile.

**Fix**
- Re-enable optimized image pipeline where possible.
- Reduce font families/weights and defer non-critical typography.

---

## What is working well now

- `src/app/sitemap.ts` implemented with static + astrologer + product URLs.
- `src/app/robots.ts` implemented with sitemap + host and utility path disallow list.
- Per-page metadata via `buildPageMetadata()` is present on key indexable pages:
  - home, kundali, astrologers list, divine store, product detail, legal pages.
- Canonical URLs are generated per page via `alternates.canonical`.
- Social metadata (Open Graph + Twitter card) is centrally generated.
- JSON-LD is in place:
  - Organization + WebSite + FAQ on home,
  - Product + Breadcrumb on PDPs.
- Legacy astrologer URL (`/astrologers/[id]`) redirects to canonical slug profile route.
- `noindex` coverage exists on utility sections:
  - cart, checkout, login, signup, booking flow, dashboard.
- Legal pages (`/privacy`, `/terms`, `/refund`) are live and indexable.
- `.env.local.example` includes `NEXT_PUBLIC_SITE_URL` for canonical origin.

---

## Page-level snapshot (current)

| Page | Metadata status | Indexing | Notes |
|------|------------------|----------|-------|
| `/` | Strong custom metadata + JSON-LD | Index | Good baseline |
| `/kundali` | Custom metadata | Index | Good |
| `/astrologers` | Custom metadata | Index | Good |
| `/{astrologerSlug}` | Dynamic metadata | Index | Good canonical pattern |
| `/astrologers/[id]` | Redirect only | N/A | Good legacy handling |
| `/divine-store` | Custom metadata | Index | Good |
| `/divine-store/product/[id]` | Dynamic metadata + Product schema | Index | Good |
| `/privacy`, `/terms`, `/refund` | Custom metadata | Index | Good trust pages |
| `/cart`, `/checkout`, `/login`, `/signup`, `/dashboard` | Metadata present through layouts/pages | Noindex | Correct |
| `/estore` | No dedicated metadata | Index (currently) | Should redirect/noindex |

---

## Recommended action plan

### Next 1 day

1. Wire `rootLayoutMetadata()` in `src/app/layout.tsx`.
2. Resolve `/estore` by redirecting to `/divine-store` (or noindex+canonical fallback).
3. Ensure favicon/icon metadata is stable and not unintentionally regressed.

### Next 3-5 days

4. Improve CWV: image optimization path + font trimming.
5. Validate production canonical host via `NEXT_PUBLIC_SITE_URL` in deployed env.
6. Run live checks in Google Search Console and Lighthouse after deploy.

---

## Key references audited

- `src/app/layout.tsx`
- `src/lib/seo/metadata.ts`
- `src/lib/seo/site.ts`
- `src/lib/seo/jsonLd.ts`
- `src/app/sitemap.ts`
- `src/app/robots.ts`
- `src/app/opengraph-image.tsx`
- `src/app/(site)/page.tsx`
- `src/app/(site)/kundali/page.tsx`
- `src/app/(site)/astrologers/page.tsx`
- `src/app/(site)/[astrologerId]/page.tsx`
- `src/app/(site)/astrologers/[astrologerId]/page.tsx`
- `src/app/(site)/divine-store/page.tsx`
- `src/app/(site)/divine-store/product/[productId]/page.tsx`
- `src/app/(site)/estore/page.tsx`
- `next.config.ts`

---

## Validation note

This is a code-level audit. Final confidence still depends on:
- production crawlability (Search Console),
- rendered HTML checks,
- real CWV field data (CrUX / PSI),
- and post-deploy live crawl verification.

