# Neuvante Frontend — Production Audit Report

**Scope:** `perfume/client` — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4.
**Method:** Full read of state stores, remaining client-fetch pages, error handling, accessibility, bundle configuration, and type-safety hotspots. Every finding cites the exact file/line it was verified against. Findings are tagged **CONFIRMED** or **POTENTIAL**.
**Already fixed this cycle (not re-flagged below):** the homepage, shop listing, product detail, search, categories, and the entire admin panel (~20 pages) were converted this session from client-side `useEffect` fetch-on-mount to server-rendered initial data with `loading.tsx` skeletons; a shared root `app/layout.tsx` was added (previously each route group had its own full `<html>`); backend compression/caching was added. This report covers what's **left**, plus code-quality issues those changes didn't touch.

---

## 1. Critical / High-Priority Issues

### 1.1 No error boundaries anywhere in the application

- **Issue:** Zero `error.tsx`, `global-error.tsx`, or `not-found.tsx` files exist anywhere under `app/**` (confirmed via exhaustive glob search).
- **Severity:** High
- **Location:** Entire `perfume/client/app/` tree (absence, not a specific file).
- **Why it is a problem:** Any uncaught render-time exception — a bad/missing field on a product, a null category, an unexpected API response shape — falls through to Next.js's raw default error screen (in production, a bare "Application error: a client-side exception has occurred" white page) with no recovery affordance, no "Try again" button, and no logging hook. Any invalid URL shows Next's default plain-text 404 instead of a themed page.
- **Potential impact:** Combined with the `any`-typed pricing logic in §1.2, this is not a theoretical risk — a single malformed API response on a product page could white-screen a customer mid-purchase with no way to recover except a manual reload.
- **Recommended fix:** Add a root `app/global-error.tsx` and a root `app/not-found.tsx` at minimum; add route-level `error.tsx` for the storefront (`(home)`) and admin (`(admin)`) route groups so a failure in one section doesn't have to fall all the way to the global boundary.
- **Priority:** P0.

### 1.2 Untyped (`any`), unguarded pricing logic in the two most customer-facing components

- **Issue:** `ProductCard.tsx:15` (`product: any`) and `ProductDetailInteractive.tsx:37` (`product: any`, `initialReviews: any[]`) — the components responsible for **every price display** in the storefront (shop grid, homepage, wishlist grid, product detail page) — compute prices via untyped `||` fallback chains.
- **Severity:** High
- **Location:** `components/shop/ProductCard.tsx:63,68,71`; `components/shop/ProductDetailInteractive.tsx:102-104`. Example: `Math.min(...variants.map((v: any) => v.sellingPrice || v.price))`.
- **Why it is a problem:** `||` treats `0` as falsy. If `sellingPrice` is legitimately `0` (a misconfigured "free" promo variant, or an admin-side data-entry slip — `AddProductForm.tsx` itself has 20 `any`-typed spots), the fallback chain silently falls through to `.price`, which may not exist on that shape, rendering `NaN`/`৳undefined`. Because everything here is `any`, TypeScript cannot catch a renamed/missing field at compile time — a backend response shape change would only surface as a wrong price in production, not a build failure.
- **Potential impact:** Customer-visible incorrect pricing, with no error boundary (§1.1) to contain a resulting crash if the bad value propagates into a `.toFixed()` or similar call.
- **Recommended fix:** Introduce a proper `StoreProduct`/`ProductVariant` TypeScript interface (one already exists server-action-side in `actions/store.ts` — reuse it) for both components' props; replace `||` fallback chains with explicit `??`/nullish-coalescing plus an explicit check for "is this a valid positive number," not just truthiness.
- **Priority:** P0/P1.

### 1.3 `/profile` was never converted to SSR and falls back to fake hardcoded identity data

- **Issue:** `app/(my-profile)/profile/page.tsx` (lines 35-59) is still `"use client"` with a `useEffect` fetch of `getCurrentUser()` — despite a `loading.tsx` skeleton existing for this route, the page itself was missed from this session's SSR conversion pass. Worse: if `getCurrentUser()` fails (expired session, transient network error, **or the visitor is simply not logged in**), the form is silently populated with hardcoded placeholder data — `firstName="Neuvante"`, `lastName="Customer"`, `email="customer@neuvante.com"`, `phone="+880 1711-000000"` — instead of showing an error or redirecting to login.
- **Severity:** High
- **Location:** `app/(my-profile)/profile/page.tsx:35-59` (fetch + fallback), no route guard anywhere in `(my-profile)/layout.tsx` or this page.
- **Why it is a problem:** A user whose session silently expired mid-visit sees what looks like their own account page pre-filled with obviously-fake info, which is confusing and, if they then hit "Update profile" while a stale-but-still-briefly-valid cookie exists, could overwrite their real name/phone with "Neuvante Customer" server-side. An anonymous visitor navigating directly to `/profile` sees the same fake-populated form rather than a login prompt, since there is no frontend route guard on this route tree at all (see §2.7).
- **Potential impact:** Data-loss risk (real profile data overwritten with placeholder text) and confusing UX for expired-session users.
- **Recommended fix:** Convert to a Server Component fetching `getCurrentUser()` server-side (matching the pattern already used everywhere else this session) and `redirect('/login')` on failure, instead of rendering placeholder data.
- **Priority:** P1.

### 1.4 `/admin/analysis` was missed from the SSR conversion and has a genuine race condition

- **Issue:** `app/(admin)/admin/analysis/page.tsx` remains `"use client"` with `useEffect(() => fetchStats(dateRange), [dateRange])` (lines 181-183) and no `loading.tsx` exists for this route. `fetchStats` has no request-sequencing or abort logic.
- **Severity:** Medium/High
- **Location:** `app/(admin)/admin/analysis/page.tsx:143-183`.
- **Why it is a problem:** This page's own UI encourages rapid tab-switching between date ranges (Today/Week/Month/Year/Custom). If a user switches ranges quickly, an older/slower request can resolve _after_ a newer one and overwrite `stats` with stale data — a real, not theoretical, out-of-order race given how the UI is designed to be used.
- **Recommended fix:** Add a request-sequencing guard (an incrementing ref/token checked before applying the response, or `AbortController` cancelling the previous request on each new `dateRange` selection); convert to the SSR + `loading.tsx` pattern used elsewhere for the initial load, keeping client-side refetch only for range changes.
- **Priority:** P1.

---

## 2. Medium-Priority Improvements

### 2.1 Cart and wishlist have no cross-tab synchronization

- **Location:** `store/cart.ts`, `store/wishlist.ts` — both persist to `localStorage` via a module-level singleton with no `window.addEventListener("storage", ...)` listener (confirmed absent via grep).
- **Why it's a problem:** Each open browser tab gets an independent in-memory copy of cart/wishlist state. If a user adds items in two tabs, whichever tab writes to `localStorage` last silently overwrites the other's additions; on reload, one tab's changes are lost with no warning.
- **Recommended fix:** Add a `storage` event listener that re-syncs in-memory state when another tab writes to the same key.
- **Priority:** P2.

### 2.2 Wishlist silently desyncs from the server on a failed background sync

- **Location:** `store/wishlist.ts:52-78` (`toggleItem`).
- **Why it's a problem:** The UI optimistically flips the wishlist icon and calls `notify()` _before_ the backend sync call; if that backend call throws, the catch block only does `console.error` — no rollback, no user-facing error. The success toast at the call sites (`ProductCard.tsx:133`, `ProductDetailInteractive.tsx:121`) fires unconditionally, so a user can see "Added to wishlist" even when the backend call actually failed, discovering the desync only on next full reload.
- **Recommended fix:** Roll back the optimistic UI state on a caught error and surface a toast reflecting the actual outcome, not an assumed one.
- **Priority:** P2.

### 2.3 Redundant identity fetches on every profile/checkout navigation

- **Location:** `components/common/navbar/Navbar.tsx:51-59` (`getCurrentUser()` on mount, rendered as root chrome on every page), plus independent calls in `app/(my-profile)/profile/page.tsx:38`, `app/(home)/checkout/page.tsx:95`, and `store/wishlist.ts:20` (`initializeWishlist`).
- **Why it's a problem:** A single navigation to `/profile` or `/checkout` can fire `getCurrentUser()` (`GET auth/me`) 2-4 times from independent, uncoordinated call sites with no shared cache (no SWR/React Query in use). Not a correctness bug (each call is idempotent) but unnecessary backend load and stacked latency.
- **Recommended fix:** Wrap `getCurrentUser` in a request-deduping cache (React's `cache()` for server-side calls, or a small client-side shared context/store for the client-side callers) so one navigation triggers at most one call.
- **Priority:** P2.

### 2.4 Systemic unlabeled form inputs via the shared `FormField` component

- **Location:** `components/common/form/FormField.tsx:18-20` (renders `<Label>` with no `htmlFor`, no caller passes a matching `id`) — used in 6 files: `AddProductForm.tsx`, `FaqModal.tsx`, `ReviewModal.tsx`, `CouponModal.tsx`, `CategoryModal.tsx`. The checkout page's local `Field` helper (`app/(home)/checkout/page.tsx:727-737`) has the identical defect, affecting all 8 shipping-address fields.
- **Why it's a problem:** Labels are visually present but not programmatically associated with their inputs — screen readers won't announce field purpose on focus, and clicking label text won't focus the input. Notably, the auth pages (login/register/change-password) _do_ use the correct `htmlFor`/`id` pattern, so the codebase knows the right approach in some places but not others.
- **Recommended fix:** Add `id` props to `FormField`/checkout's `Field` and thread them through to both the `<Label htmlFor>` and the wrapped `<Input id>`.
- **Priority:** P2.

### 2.5 `/profile/settings` and `/profile/notifications` are non-functional UI facades

- **Location:** `app/(my-profile)/profile/settings/page.tsx` — the "Change password" card (lines 80-99) and "Delete account" button (106-111) have no `onClick` handlers at all; `app/(my-profile)/profile/notifications/page.tsx` renders three hardcoded mock notifications (lines 7-11) with a fake `setTimeout(300)` "loading" state and no real backend integration.
- **Why it's a problem:** These render as if fully functional but do nothing — the settings page's password card duplicates (and conflicts with) the actually-functional dedicated `/profile/change-password` page. This is incomplete/placeholder functionality shipped as if finished.
- **Recommended fix:** Either wire these up to real backend actions or clearly mark them "Coming soon" until they are.
- **Priority:** P2.

### 2.6 Broken `/forgot-password` link

- **Location:** `app/(auth)/login/page.tsx:178-183` links to `/forgot-password`; no such route exists anywhere in `app/` (confirmed via glob).
- **Why it's a problem:** Combined with the missing `not-found.tsx` (§1.1), clicking this link on a core auth flow produces Next's generic unstyled default 404 page.
- **Recommended fix:** Either build the forgot-password flow or remove/disable the link until it exists.
- **Priority:** P2.

### 2.7 No frontend route guard on `/admin` or `/profile`

- **Location:** No `middleware.ts` in `perfume/client`; neither `(my-profile)/layout.tsx` nor `(admin)/layout.tsx` nor any individual admin page performs a server-side session check + redirect.
- **Why it's a problem:** The backend independently enforces auth on all real data endpoints, so no actual data leaks to unauthenticated visitors — but page **shells** (admin sidebar/nav, the "My Account" layout, and per §1.3 the profile form's fake-fallback UI) render fully for anonymous visitors who navigate directly to these routes, rather than redirecting to login.
- **Recommended fix:** Add a shared server-side guard (either a `middleware.ts` or a check at the top of each protected layout) that reads the session and `redirect("/login?callbackUrl=...")` for unauthenticated visitors.
- **Priority:** P2.

### 2.8 `next.config.ts` disables all Next.js image optimization

- **Location:** `next.config.ts:9-11` (`images: { unoptimized: true }`).
- **Why it's a problem:** Every `<Image>` in the app (product photos, hero banners) is served as-is with no automatic WebP/AVIF conversion, resizing, or responsive `srcset` generation — this materially inflates page weight on exactly the pages (shop, product detail) that were otherwise just optimized for fast SSR this session.
- **Recommended fix:** Re-enable image optimization once a compatible image loader/CDN is confirmed available in the deployment target; if the current hosting genuinely can't support Next's built-in optimizer, consider a third-party loader config instead of disabling optimization entirely.
- **Priority:** P2.

### 2.9 `recharts` eagerly imported on the admin analysis page

- **Location:** `app/(admin)/admin/analysis/page.tsx:32-40` — direct top-level `import { ... } from "recharts"` in a `"use client"` page, no `next/dynamic`.
- **Why it's a problem:** The blast radius is contained to this one page's own chunk (confirmed `recharts` isn't imported anywhere else), but the full library loads and parses before the page is interactive, even before any chart scrolls into view.
- **Recommended fix:** Wrap the chart components in `next/dynamic(() => import(...), { ssr: false, loading: () => <Skeleton /> })`.
- **Priority:** P3.

### 2.10 Missing abort/unmount guards on remaining client-fetch pages

- **Location:** `app/(home)/orders/[id]/page.tsx:48-61`, `app/(my-profile)/profile/orders/page.tsx:45-54`, `app/(my-profile)/profile/orders/[id]/page.tsx`, `app/(my-profile)/profile/wishlist/page.tsx:17-27` — none use `AbortController` or an `isMounted` guard.
- **Why it's a problem:** React 19 will log a dev warning rather than crash on a "setState after unmount," so actual user-facing impact is low in isolation — but combined with zero error boundaries (§1.1), this is unguarded plumbing worth cleaning up as a systemic pattern rather than a one-off.
- **Recommended fix:** Add abort/unmount guards, or convert these remaining pages to the SSR pattern used elsewhere (most are good candidates — order detail and order history are server-fetchable).
- **Priority:** P3.

---

## 3. Low-Priority Cleanup

| Issue                                                                                  | Location                                                                                                                                                                | Note                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unhandled `localStorage` exceptions                                                    | `store/cart.ts:66,72,84,89` (and `wishlist.ts` equivalents)                                                                                                             | `setItem`/`removeItem` calls aren't wrapped in try/catch (only initial load is); Safari private browsing or a privacy extension blocking storage would throw and silently skip the `notify()` call. |
| Confirmed dead code                                                                    | `components/shop/product-detail/{ProductBreadcrumbs,ProductGallery,ProductInfo,ProductTabs,SimilarProducts}.tsx`, `components/common/navbar/{DesktopNav,MobileNav}.tsx` | Zero importers anywhere in `app/` — safe to delete.                                                                                                                                                 |
| Duplicated `parsePrice()` helper                                                       | 4 separate files (checkout, both order-detail pages, profile orders list)                                                                                               | Each takes `val: any` and silently returns `0` on any unrecognized shape rather than surfacing an error. Consolidate into one shared, properly-typed utility.                                       |
| Leftover unrelated brand name in localStorage keys                                     | `store/cart.ts` (`"neuvante-apa-cart"`), `store/wishlist.ts` (`"neuvante-apa"`)                                                                                         | Harmless but suggests copy-pasted boilerplate from a template project; rename for clarity if ever doing a data-migration-aware pass.                                                                |
| `admin/orders/CreateOrderClient.tsx` (12), `admin/lots/LotsClient.tsx` (9) `any` usage | admin-only, money-handling                                                                                                                                              | Lower risk than §1.2 since these aren't customer-facing, but same class of issue — worth typing eventually.                                                                                         |

---

## 4. Things Already Implemented Well

- **Checkout never trusts client-submitted price or stock.** The checkout payload sends only `{ productId, variantId, quantity }` per line item — server-side, `store.service.ts` always re-fetches and recomputes price/stock from the database, throwing on stale/invalid items. This is a genuinely solid piece of the codebase and the most important thing to get right in an e-commerce checkout.
- **No memory leaks found.** Every `addEventListener` in the codebase (`Navbar.tsx`'s outside-click handler, `OrdersClient.tsx`'s scroll/click handlers) is correctly cleaned up in its effect's return function.
- **`jsPDF` is already correctly dynamically imported** (`OrderDetailClient.tsx`) — only loads when "Download invoice" is actually clicked, not bundled eagerly.
- **Real client-side validation on login, register, change-password, and checkout** — required-field checks, email regex, password length/match checks, bKash phone format validation — this is not just "trust the backend error."
- **No secrets exposed via `NEXT_PUBLIC_*`** — only a public API base URL and the site's own public URL are exposed; `.env` is correctly gitignored and not tracked.
- **Accessibility on the core shopping interaction is solid** — `ProductCard.tsx`'s wishlist/cart buttons are real `<button>` elements with `aria-label`s, product images have meaningful `alt` text, and the codebase-wide `<div onClick>` anti-pattern is essentially absent (only one non-interactive occurrence found, and it isn't acting as a fake button).
- **The SSR conversion work completed this session** (home, shop, product detail, search, categories, and ~20 admin pages) is holding up well — no regressions found in this audit pass for those specific pages.

---

## 5. Performance Audit Summary (client-side)

**Highest impact:**

1. `images: { unoptimized: true }` (§2.8) — affects every product photo on the highest-traffic pages.
2. `/admin/analysis` missed SSR conversion + real race condition (§1.4).
3. `/profile` missed SSR conversion (§1.3) — also a correctness issue, not just perf.
4. Redundant `getCurrentUser()` calls stacking latency on profile/checkout navigation (§2.3).

**Lower impact:** `recharts` eager import scoped to one admin page (§2.9); missing abort guards on a handful of remaining client-fetch pages (§2.10).

---

## 6. Architecture & Code Quality Review

- **Overall structure is sound** — the App Router route-group organization, the Server Component + client-"island" pattern established this session, and the shared UI component library (`components/ui/`) are consistent and idiomatic for this stack.
- **The main inconsistency** is that a handful of pages (`/profile`, `/admin/analysis`) and features (`/profile/settings`, `/profile/notifications`) were either missed by the SSR conversion pass or shipped as incomplete facades — this reads as leftover work-in-progress rather than a structural design problem.
- **No god-components, no circular dependencies, no duplicate business logic** were found on the client side (the checkout/pricing logic duplication concern is a _backend_ finding — see `SERVER_AUDIT_REPORT.md` §8).
- **No rewrite is justified anywhere in the client codebase.** Every finding in this report is a targeted, fixable gap (missing error boundary, one un-converted page, a few unguarded effects, some `any` types) — not evidence of a structural problem requiring a redesign.

---

## 7. Final Executive Summary

### Critical Issues

_(none rated Critical on the client side in isolation — the closest is §1.2, rated High because its blast radius is amplified by §1.1's absent error boundaries)_

### High-Priority Issues

1. No error boundaries anywhere in the app (§1.1).
2. `any`-typed, unguarded pricing logic in `ProductCard`/`ProductDetailInteractive` (§1.2).
3. `/profile` not SSR'd + fake fallback identity data on session failure (§1.3).
4. `/admin/analysis` missed SSR conversion + real out-of-order race on tab-switching (§1.4).

### Medium-Priority Improvements

Cross-tab cart/wishlist desync (§2.1), silent wishlist desync on backend failure (§2.2), redundant identity fetches (§2.3), unlabeled form inputs via shared `FormField` (§2.4), non-functional settings/notifications pages (§2.5), broken forgot-password link (§2.6), no route guard on protected routes (§2.7), disabled image optimization (§2.8), eager `recharts` import (§2.9), missing abort guards on remaining client-fetch pages (§2.10).

### Low-Priority Cleanup

See §3 table — unhandled localStorage exceptions, confirmed dead code, duplicated `parsePrice()` helper, leftover unrelated branding in storage keys, admin-only `any` usage.

### Production Readiness

**Close to ready, with real gaps.** The core shopping/checkout experience is solid (server-validated pricing, real client-side validation, no memory leaks, good accessibility on the primary purchase flow). The blocking concerns before a confident production launch are the complete absence of error boundaries (§1.1) paired with untyped pricing logic (§1.2) — together these mean a single unexpected API response shape could crash a customer's session with no graceful recovery — and the `/profile` page's fake-fallback-identity behavior (§1.3), which is a real data-integrity risk, not just a polish issue.

### Recommended Fix Order

1. **Correctness/data-integrity (do first):** §1.3 (`/profile` SSR + redirect-on-failure instead of fake data), §1.2 (type the pricing-critical components).
2. **Resilience:** §1.1 (add error boundaries — this alone contains the blast radius of any future bug like §1.2).
3. **Remaining critical backend/API problems:** none client-side beyond the above; see `SERVER_AUDIT_REPORT.md` for backend priorities that this report's checkout-trust finding (§4) depends on staying true.
4. **Performance bottlenecks:** §2.8 (re-enable image optimization), §1.4 (fix the analysis-page race + convert to SSR), §2.3 (dedupe identity fetches).
5. **Client-side issues:** §2.4-§2.7, §2.10.
6. **Code quality/cleanup:** §3 table items.
